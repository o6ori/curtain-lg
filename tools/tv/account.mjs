// One account on two TVs, against a copy of the account server on this machine (ACCOUNT_SERVER, the accounts repo's
// tests/server.mjs): signing in, joining two TVs' profiles, a server that is away, signing out, somebody else signing in.
import http from "node:http";
import path from "node:path";
import { options as curtain } from "./curtain.mjs";
import { openTv } from "./tv.mjs";

const SERVER = process.env.ACCOUNT_SERVER || "http://127.0.0.1:8977";
const engine = process.argv[2];
const EMAIL = `lg-${engine}-${Date.now()}@example.com`;
const SECRETS = { debrid: `debrid-key-${engine}-000001`, addon: "https://sources.example/key-in-the-link/manifest.json", pin: "4711" };

// In front of the server: the headers a browser asks for, a way to be away, and a record of what the TVs sent.
const sent = [];
let away = false;
const front = http.createServer(async (req, res) => {
  const parts = [];
  for await (const part of req) parts.push(part);
  if (away) return void req.socket.destroy();
  const allow = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": req.headers["access-control-request-headers"] || "*", "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS" };
  if (req.method === "OPTIONS") {
    res.writeHead(204, allow);
    return void res.end();
  }
  const body = Buffer.concat(parts).toString();
  const headers = {};
  for (const name of ["authorization", "apikey", "content-type"]) if (req.headers[name]) headers[name] = req.headers[name];
  const answer = await fetch(SERVER + req.url, { method: req.method, headers, body: req.method === "GET" ? undefined : body });
  const text = await answer.text();
  sent.push({ path: req.url, body, status: answer.status, answer: text.slice(0, 300) });
  res.writeHead(answer.status, { ...allow, "Content-Type": "application/json" });
  res.end(answer.status === 204 ? undefined : text);
});
await new Promise((ready) => front.listen(0, "127.0.0.1", ready));
const address = `http://127.0.0.1:${front.address().port}`;

const seed = (url, tv) => {
  // The app's own settings file writes empty values over what it finds; these two stay.
  window.__NUVIO_ENV__ = Object.defineProperties({}, { NUVIO_SUPABASE_URL: { value: url, enumerable: true }, NUVIO_SUPABASE_ANON_KEY: { value: "public-key", enumerable: true } });
  if (sessionStorage.getItem("test_seeded")) return;
  sessionStorage.setItem("test_seeded", "1");
  const put = (name, value) => localStorage.setItem(name, JSON.stringify(value));
  const now = Date.now();
  put("curtainFirstRun", "over");
  put("curtainTmdbKey", "0123456789abcdef0123456789abcdef");
  put("profiles", tv.profiles.map((name, at) => ({ id: String(at + 1), name, isPrimary: at === 0, avatarColorHex: "#1E88E5" })));
  put("debridSettings", { allDebridApiKey: tv.key });
  put("installedAddonUrls", [`${window.__TV_TEST_BASE__}/fx`, tv.addon]);
  put("watchProgressItems", tv.half.map(([profileId, id, title], n) => ({ profileId, contentId: id, contentType: "movie", videoId: id, title, positionMs: 1800000, durationMs: 5400000, updatedAt: now - n * 60000 })));
  put("savedLibraryItems", tv.list.map(([profileId, id, title]) => ({ profileId, contentId: id, contentType: "movie", title, poster: "https://image.tmdb.org/t/p/w342/p1.jpg", updatedAt: now })));
  put("watchedItems", tv.seen.map(([profileId, id, title]) => ({ profileId, contentId: id, contentType: "movie", title, watchedAt: now, season: null, episode: null })));
};
const starting = (tv) => ({ ...curtain, account: true, init: `(${seed})(${JSON.stringify(address)},${JSON.stringify(tv)});` });

export const options = starting({
  profiles: ["Sam", "Pim"],
  key: SECRETS.debrid,
  addon: SECRETS.addon,
  half: [["1", "tt9100000", "Harbor Lights"], ["2", "tt9100001", "Pims film"]],
  list: [["1", "tt9100002", "Sams list"]],
  seen: [["1", "tt9100003", "Sam saw this"]]
});
const second = starting({
  profiles: ["Sam", "Noa", "Bo"],
  key: "debrid-key-of-the-second-tv",
  addon: "https://other.example/second/manifest.json",
  half: [["1", "tt9100004", "Seen here"], ["2", "tt9100005", "Noas film"]],
  list: [["1", "tt9100006", "Listed here"]],
  seen: []
});

const read = (tv, key) => tv.js(`localStorage.getItem(${JSON.stringify(key)})`).then((value) => JSON.parse(value || "null"));
const names = async (tv) => ((await read(tv, "profiles")) || []).map(({ id, name }) => `${id} ${name}`).join(", ");
const ids = async (tv, key) => ((await read(tv, key)) || []).map(({ profileId, contentId }) => `${profileId}:${contentId}`).sort().join(" ");

export default async (one) => {
  const wrong = [];
  const check = (name, right, now) => {
    if (!right) wrong.push(name);
    console.log(right ? "ok " : "BAD", name, "|", String(now ?? "").slice(0, 400));
  };
  const until = async (name, look, expect, ms = 20000) => {
    const end = Date.now() + ms;
    let now = await look().catch(String);
    while (!expect.test(now) && Date.now() < end) {
      await one.wait(250);
      now = await look().catch(String);
    }
    check(name, expect.test(now), now);
  };
  const page = (tv) => () => tv.js("[...document.querySelectorAll('.screen')].filter(n=>n.offsetWidth).map(n=>'#'+n.id).join()+' '+document.body.innerText.replace(/\\s+/g,' ').slice(0,700)");
  const signIn = async (tv, email) => {
    await tv.until("document.querySelector('.su-typed')", 25000);
    const code = (await tv.js("document.querySelector('.su-typed').textContent")).replace(/\s/g, "");
    const answer = await fetch(`${SERVER}/test/approve`, { method: "POST", body: JSON.stringify({ code, email }) });
    if (!answer.ok) throw new Error(`the phone could not approve: ${await answer.text()}`);
  };
  const goHome = (tv, name) => until(name, page(tv), /^#(home|profileSelection|curtain)/, 25000);
  const settings = async (tv) => {
    await tv.js("location.hash='#settings'");
    await tv.wait(300);
    for (let i = 0; i < 6 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused')")); i += 1) await tv.key("up", 1, 250);
    for (let i = 0; i < 8 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused[data-route=settings]')")); i += 1) await tv.key("right", 1, 200);
    await tv.key("ok");
    await tv.until("document.querySelector('[data-section=account]')", 15000);
    await tv.js(`document.querySelector('[data-section=account]').click()`);
    await tv.wait(1500);
  };
  const pick = async (tv) => {
    if (await tv.js("!!(document.querySelector('#profileSelection')||{}).offsetWidth")) await tv.key("ok");
    await tv.wait(1500);
  };
  const two = await openTv(engine, path.join("/tmp/tv", `account2-${engine}`), second);
  try {
    // The first TV starts the account.
    await one.open();
    await one.until("document.querySelector('.su-typed')", 25000);
    await one.shot("a1-code");
    await signIn(one, EMAIL);
    await goHome(one, "the first TV goes in by itself");
    await pick(one);
    await one.shot("a2-in");
    const rows = async (what) => (await (await fetch(`${SERVER}/test/sql`, { method: "POST", body: what })).json()).rows;
    await until("its profiles are in the account", () => rows(`select string_agg(profile_index || ' ' || name, ', ' order by profile_index) from public.profiles p join auth.users u on u.id = p.user_id where u.email = '${EMAIL}'`), /1 Sam, 2 Pim/);
    await one.wait(9000);
    const all = () => sent.map(({ body }) => body).join("\n");
    check("no key, link or PIN was sent", !new RegExp(`${SECRETS.debrid}|sources\\.example|profileGuards|0123456789abcdef0123`).test(all()), "");
    check("nothing was refused", !sent.some(({ status }) => status >= 400), sent.filter(({ status }) => status >= 400).map((x) => `${x.status} ${x.path} ${x.body.slice(0, 80)} ${x.answer}`).join("; "));
    console.log("asked:", [...new Set(sent.map(({ path: at }) => at.split("/").pop()))].join(" "));

    // The second TV joins with its own.
    await two.open();
    await signIn(two, EMAIL);
    await goHome(two, "the second TV goes in");
    await until("two lists of profiles became one", () => names(two), /1 Sam, 2 Pim, 3 Bo/);
    await pick(two);
    await two.wait(9000);
    await until("both histories of Sam, none of Noa", () => ids(two, "watchProgressItems"), /1:tt9100000.*1:tt9100004/);
    check("Noa's film is not on Pim's", !/2:tt9100005/.test(await ids(two, "watchProgressItems")), await ids(two, "watchProgressItems"));
    await until("the list of both TVs", () => ids(two, "savedLibraryItems"), /1:tt9100002.*1:tt9100006/);
    await until("what Sam saw", () => ids(two, "watchedItems"), /1:tt9100003/);
    check("its own key stayed", /second-tv/.test(JSON.stringify(await read(two, "debridSettings"))), JSON.stringify(await read(two, "debridSettings")).slice(0, 200));
    check("its own link stayed", /other\.example/.test(JSON.stringify(await read(two, "installedAddonUrls"))), JSON.stringify(await read(two, "installedAddonUrls")));
    await until("a copy of Noa was kept", () => two.js("new Promise(d=>{const r=indexedDB.open('curtain_safety_copies');r.onsuccess=()=>{const q=r.result.transaction('copies').objectStore('copies').getAll();q.onsuccess=()=>d(q.result.map(c=>c.values.profiles).join())}})"), /Noa/);
    await two.shot("b1-in");

    // The server is away: the first TV opens as always, and keeps what happens.
    away = true;
    await one.open();
    await one.wait(3500);
    await goHome(one, "opens while the server is away");
    await pick(one);
    await one.wait(2500);
    await one.js("localStorage.setItem('watchProgressItems', JSON.stringify([{profileId:'1',contentId:'tt9100007',contentType:'movie',videoId:'tt9100007',title:'Seen while away',positionMs:900000,durationMs:5400000,updatedAt:Date.now()}].concat(JSON.parse(localStorage.getItem('watchProgressItems')))))");
    away = false;
    await one.open();
    await one.wait(2500);
    await pick(one);
    await until("what happened meanwhile arrives", () => rows(`select string_agg(distinct content_id, ' ') from public.watch_progress p join auth.users u on u.id = p.user_id where u.email = '${EMAIL}'`), /tt9100007/, 30000);
    await until("the first TV has Bo and the other TV's history", async () => `${await names(one)} ${await ids(one, "watchProgressItems")}`, /3 Bo.*tt9100004/, 25000);

    // The account's page, and signing out.
    await settings(one);
    await until("the account's page", page(one), /Keys, links and profile PINs stay on each TV/);
    await one.shot("a3-account");
    await one.js("document.querySelector('[data-focus-key=\"account:signout\"]').click()");
    await one.wait(700);
    await one.shot("a4-sign-out");
    await one.js("document.querySelector('[data-dialog-option-id=keep]').click()");
    await until("signing out asks to sign in", page(one), /^#signIn/);
    check("everything is still here", /Pim/.test(await names(one)) && /tt9100007/.test(await ids(one, "watchProgressItems")), await names(one));

    // Somebody else signs in on the first TV.
    await signIn(one, `other-${EMAIL}`);
    await until("the TV starts fresh for somebody else", async () => `[${await names(one)}] ${await ids(one, "watchProgressItems")} ${JSON.stringify(await read(one, "debridSettings"))}`, /^(?!.*(Pim|tt9100|debrid-key))/, 25000);
    await one.wait(4000);
    await one.shot("a5-somebody-else");
    check("signed in as somebody else", Boolean(await one.js("!!localStorage.getItem('access_token')")), await page(one)());
    await until("and the account of the other got nothing of Sam", () => rows(`select count(*) from public.watch_progress p join auth.users u on u.id = p.user_id where u.email = 'other-${EMAIL}'`), /^0/);

    // The second TV is given away.
    await settings(two);
    await two.js("document.querySelector('[data-focus-key=\"account:signout\"]').click()");
    await two.wait(700);
    await two.js("document.querySelector('[data-dialog-option-id=clear]').click()");
    await until("cleared", async () => `${await two.js("!localStorage.getItem('access_token')")} [${await names(two)}] ${JSON.stringify(await read(two, "debridSettings"))} ${await page(two)()}`, /^true (?!.*(Pim|second-tv))/, 25000);
    await two.wait(3000);
    await two.shot("b2-cleared");
    console.log("cleared:", await page(two)());
  } finally {
    if (two.logs.length) console.log("second TV:", [...new Set(two.logs)].slice(0, 12).join("\n"));
    await two.close();
    front.close();
    front.closeAllConnections?.();
  }
  if (wrong.length) throw new Error(`${wrong.length} wrong: ${wrong.join("; ")}`);
};
