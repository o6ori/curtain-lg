// The Sports page: a link and a key typed on the phone, the cards, the filters, the tables, a game that plays.
import { createRequire } from "node:module";
import { options as setup } from "./setup.mjs";

const { createPluginHttpServer } = createRequire(import.meta.url)("../../services/plugin-http.cjs");
// Several engines can be tried at once.
const PORT = 2740 + (Number(process.argv[2]) % 40);
const HOUR = 3_600_000;
const badge = (hue) => `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><path d="M48 4 88 20v32q0 26-40 40Q8 78 8 52V20z" fill="hsl(${hue},80%,45%)"/><path d="M30 34h36v10H30zm0 18h36v10H30z" fill="#fff"/></svg>`;
const teams = ["Copper Hawks", "Salt Kings", "Harbor Bears", "Glass Foxes", "Iron Gulls", "Paper Wolves", "River Stags", "Night Owls", "Red Comets", "Blue Rams"];
const team = (n) => ({ id: n, name: teams[n % 10].split(" ")[1], displayName: teams[n % 10], abbreviation: "T" + n, logo: `https://logos.example/${n}.svg` });
const game = (id, home, away, at, state) => ({ id, date: new Date(Date.now() + at).toISOString(), homeTeam: team(home), awayTeam: team(away), state });
const coming = { description: "Scheduled" };
const played = {
  "american-football": [game(1, 1, 0, -HOUR, { description: "In progress", period: 2, score: { current: "21 - 7" } }), game(2, 3, 2, HOUR, coming), game(3, 5, 4, 2 * HOUR, coming), game(4, 7, 6, 3 * HOUR, coming), game(5, 9, 8, 4 * HOUR, coming), game(6, 2, 7, -9 * HOUR, { description: "Finished", score: { current: "10 - 24" } })],
  nba: [game(11, 14, 13, HOUR / 2, coming), game(12, 16, 15, 5 * HOUR, coming)]
};
const table = { data: [{ leagueName: "East", data: teams.map((_, n) => ({ team: team(n), statistics: [{ value: String(12 - n), displayName: "Wins" }, { value: String(n), displayName: "Losses" }] })) }] };

export const options = {
  init: setup.init.replace(/"port":\d+/, `"port":${PORT}`),
  outside(url) {
    const at = new URL(url);
    if (at.host === "logos.example") return { type: "image/svg+xml", body: badge((parseInt(at.pathname.slice(1), 10) * 53) % 360) };
    if (at.host !== "sports.highlightly.net") return setup.outside(url);
    const json = (body) => ({ type: "application/json", body: JSON.stringify(body) });
    if (at.pathname.endsWith("/standings")) return json(table);
    const today = at.searchParams.get("date") === new Date().toISOString().slice(0, 10);
    const list = (["NFL", "NBA"].includes(at.searchParams.get("league")) && today && played[at.pathname.split("/")[1]]) || [];
    return json({ data: list, pagination: { totalCount: list.length } });
  }
};

const where = `(()=>{const on=document.querySelector('.nuvio-dialog-button.focused')||document.querySelector('.cp-menu-item.focused')||document.querySelector('.sp-focus');
  const dialog=document.querySelector('.nuvio-dialog-title');const page=[...document.querySelectorAll('.screen')].find(n=>n.offsetWidth);return '#'+(page?page.id:'')+' '+(dialog?'['+dialog.textContent+'] ':'')+(on?on.className.split(' ')[0]+': '+on.textContent.replace(/\\s+/g,' ').slice(0,90):'nothing')})()`;

export default async (tv) => {
  const helper = createPluginHttpServer({ port: PORT });
  if (!helper.listening) await new Promise((resolve) => helper.listen(PORT, "127.0.0.1", resolve));
  const steps = [];
  const check = (name, right, now) => {
    steps.push(right);
    console.log(right ? "ok " : "BAD", name, "|", now);
  };
  const press = async (keys, expect) => {
    for (const key of keys.split(" ")) await tv.key(key, 1, 220);
    await tv.wait(150);
    const now = await tv.js(where);
    check(keys, expect.test(now), now);
  };
  try {
    await tv.open();
    await tv.until("document.querySelector('.su-row.on')", 20000);
    await tv.wait(500);
    await tv.key("ok");
    await tv.until("document.querySelector('.su-address')", 15000);
    const page = await tv.js("document.querySelector('.su-address').textContent");
    const ask = async (path, value) => (await fetch(new URL(`api/${path}`, page), value ? { method: "POST", body: JSON.stringify({ value }) } : undefined)).json();
    check("not a link", (await ask("sports", "hello")).answer === "NOT_A_LINK", "");
    check("a list of channels", (await ask("sports", `${tv.base}/fx/channels.m3u`)).answer === "SAVED", "");
    const wrong = (await ask("games", "x y")).answer;
    check("wrong key", wrong === "WRONG_SHAPE", wrong);
    check("right key", (await ask("games", "0123456789abcdef0123456789abcdef")).answer === "SAVED", "");
    const state = await ask("state");
    check("the phone is told", state.lists["sports-links"].length === 1 && state.saved.includes("games") && !JSON.stringify(state).includes("channels.m3u?"), JSON.stringify(state.lists));
    await tv.shot("g0-phone");
    await tv.key("back");
    await tv.wait(600);
    check("back from the phone's page", !/phoneSetup/.test(await tv.js(where)), await tv.js(where));
    await tv.js("localStorage.setItem('curtainFirstRun','\"over\"');location.hash='';location.reload()").catch(() => null);
    await tv.wait(1500);
    await tv.until("document.querySelector('.cp-menu-item.here')", 20000);
    await tv.wait(2500);
    await tv.shot("g0-home");
    if (!(await tv.js("!!document.querySelector('.cp-menu-item.focused')"))) await tv.key("back");
    await tv.key("right", 4);
    await press("ok", /#sports/);
    await tv.until("document.querySelectorAll('.sp-card').length > 3", 25000);
    await tv.wait(1500);
    await tv.shot("g1-page");
    await press("up", /sp-chip: grid_viewAll events · 1 live/);
    await press("up", /cp-menu-item: Sports/);
    await press("down down", /sp-large.*Hawks/);
    await press("right", /sp-large.*vs/);
    await press("down", /sp-card.*Hawks/);
    await press("down down", /sp-card/);
    await tv.shot("g2-rows");
    await press("ok", /\[.* at .*\] nuvio-dialog-button: Follow/);
    await tv.shot("g3-game");
    await press("ok", /#sports sp-card/);
    await press("down down", /sp-card/);
    await tv.hold("right", 4000);
    const drawn = await tv.js("document.querySelectorAll('.sp-card').length");
    check("only near cards are drawn", drawn < 80, String(drawn));
    await tv.shot("g4-far");
    for (let i = 0; i < 9; i += 1) await tv.key("up", 1, 120);
    await press("down", /sp-chip/);
    await press("right", /sp-chip: starMy teams/);
    await press("ok", /My teams/);
    await tv.shot("g5-mine");
    await press("right ok", /sp-chip/);
    await tv.shot("g6-football");
    await press("ok right right ok", /\[Choose sports\]/);
    await press("down down right ok", /Choose sports.*/);
    await tv.shot("g7-leagues");
    await press("back right ok", /\[Tables\]/);
    await press("ok", /\[(NFL|NBA)\]/);
    await tv.wait(700);
    await tv.shot("g8-table");
    await press("back right ok", /\[Your links\]/);
    await press("back down left down", /sp-card.*Hawks/);
    await tv.key("ok");
    await tv.until("document.querySelector('video') && document.querySelector('video').currentTime > 0.5", 20000);
    await tv.wait(1500);
    await tv.shot("g9-plays");
    console.log("plays:", await tv.js(where));
    await tv.key("back", 1, 900);
    await tv.wait(700);
    const back = await tv.js(where);
    check("back on the card", /#sports sp-card.*Hawks/.test(back), back);
    const kept = await tv.js("localStorage.getItem('watchProgressItems')||''");
    check("a game is not kept as half watched", !/Hawks|channels|film\.mp4/.test(kept), kept.slice(0, 200));
    // One link and it is dead; then the same thing with a second link that plays.
    await press("down down down right ok", /./);
    const text = "document.body.innerText.replace(/\\s+/g,' ')";
    const said = await tv.until(`/None of the links/.test(${text})`, 40000).then(() => true, () => false);
    await tv.shot("g10-broken");
    check("a dead channel says so", said, await tv.js(`${text}.slice(0,300)`));
    await tv.key("back", 1, 1200);
    await press("right", /sp-card.*Mended/);
    await tv.key("ok");
    const mended = await tv.until("document.querySelector('video') && document.querySelector('video').currentTime > 0.5", 40000).then(() => true, () => false);
    await tv.shot("g11-mended");
    check("the second link takes over", mended, await tv.js(`${text}.slice(0,200)`));
    // The first Back only puts the buttons away.
    await tv.key("back", 1, 700);
    await tv.key("back", 1, 1200);
    check("back again", /#sports/.test(await tv.js(where)), await tv.js(where));
    // Two games: a channel is held, a second one is picked, and OK goes from one to the other.
    await press("left", /sp-card.*Broken/).catch(() => null);
    await press("up up up", /sp-card.*Hawks/);
    await tv.hold("ok", 900);
    await tv.wait(400);
    await tv.shot("g12-hold");
    await press("down ok", /#sports sp-card.*Hawks/);
    check("which game waits is said", /Pick the game to watch with .*Hawks/.test(await tv.js(text)), "");
    await tv.shot("g13-picking");
    const pickOther = async () => {
      for (const key of ["down", "down", "down", "right"]) await tv.key(key, 1, 250);
      return tv.js(where);
    };
    console.log("second:", await pickOther());
    await tv.key("ok");
    const title = () => tv.js("(document.querySelector('#player .pa-pill:not(.hidden)')||{}).textContent||''");
    const plays = () => tv.until("(()=>{const v=document.querySelectorAll('video');return v.length===1&&v[0].currentTime>0.5&&!v[0].paused})()", 20000).then(() => true, () => false);
    check("the first of two plays", await plays(), "");
    const first = await title();
    check("and the other is named", /Press OK for/.test(first), first);
    await tv.shot("g14-two");
    await tv.key("ok", 1, 1500);
    check("OK plays the other", await plays(), "");
    const second = await title();
    check("and the first waits", /Press OK for .*Hawks/.test(second) && second !== first, second);
    await tv.key("left", 1, 1500);
    check("left goes back to the first", (await plays()) && (await title()) === first, await title());
    await tv.shot("g15-swapped");
    await tv.key("up", 1, 500);
    check("up brings the buttons", await tv.js("!!document.querySelector('#playerUiRoot.controls-visible')"), "");
    await tv.key("back", 1, 700);
    await tv.key("back", 1, 1200);
    check("one Back to Sports", /#sports/.test(await tv.js(where)), await tv.js(where));
    if (steps.includes(false)) throw new Error("the Sports page went wrong");
  } finally {
    helper.close();
    helper.closeAllConnections?.();
  }
};
