// A watch party of two TVs over a relay on this machine: start, join, open the host's title, stay in time, pause, jump, end.
import path from "node:path";
import { options as curtain } from "./curtain.mjs";
import { openRelay } from "./relay.mjs";
import { openTv } from "./tv.mjs";

const engine = process.argv[2];
const relay = await openRelay();
const starting = (name) => ({
  ...curtain,
  init: `${curtain.init};window.__CURTAIN_TEST_RELAYS__=["${relay.url}"];if(!localStorage.getItem("profiles"))localStorage.setItem("profiles",'[{"id":"1","name":"${name}","isPrimary":true,"avatarColorHex":"#1E88E5"}]');if(!localStorage.getItem("party_seeded")){localStorage.setItem("party_seeded","1");localStorage.setItem("watchProgressItems",localStorage.getItem("watchProgressItems").replace(/1800000/g,"120000").replace(/5400000/g,"900000"));}`
});
export const options = starting("Sam");

export default async (host) => {
  const wrong = [];
  const check = (name, right, now) => {
    if (!right) wrong.push(name);
    console.log(right ? "ok " : "BAD", name, "|", String(now ?? "").slice(0, 300));
  };
  const until = async (name, look, right, ms = 20000) => {
    const end = Date.now() + ms;
    let now = await look().catch(String);
    while (!right(now) && Date.now() < end) {
      await host.wait(200);
      now = await look().catch(String);
    }
    check(name, right(now), typeof now === "object" ? JSON.stringify(now) : now);
    return now;
  };
  const text = (tv, where) => () => tv.js(`((document.querySelector('${where}')||{}).innerText||'').replace(/\\s+/g,' ')`);
  const shows = (tv) => () => tv.js("[...document.querySelectorAll('.screen')].filter(n=>n.offsetWidth).map(n=>n.id).join()");
  const film = (tv) => () => tv.js("(()=>{const v=document.querySelector('video');return v&&v.currentTime?{at:v.currentTime,paused:v.paused,rate:v.playbackRate}:null})()");
  // Where both are at one moment.
  const apart = async () => {
    const both = await Promise.all([film(host)(), film(guest)()]);
    return both[0] && both[1] ? { ms: Math.round((both[0].at - both[1].at) * 1000), host: both[0], guest: both[1] } : null;
  };
  const near = (now) => now && Math.abs(now.ms) < 700 && !now.host.paused && !now.guest.paused;
  const guest = await openTv(engine, path.join("/tmp/tv", `party2-${engine}`), starting("Pim"));
  const home = async (tv) => {
    await tv.open();
    await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 25000);
    await tv.wait(1000);
  };
  const partyPage = async (tv) => {
    const shown = "!!(document.querySelector('.cp-menu')||{}).offsetWidth && !(document.querySelector('#player')||{}).offsetWidth && !(document.querySelector('#stream')||{}).offsetWidth";
    for (let i = 0; i < 9 && !(await tv.js(shown)); i += 1) {
      await tv.key("back", 1, 900);
      if (process.env.TV_TALK) console.log("back to", await shows(tv)());
    }
    for (let i = 0; i < 8 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused')")); i += 1) await tv.key("up", 1, 250);
    for (let i = 0; i < 8 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused[data-route=settings]')")); i += 1) await tv.key("right", 1, 200);
    await tv.key("ok");
    await tv.until("document.querySelector('[data-section=contentDiscovery]')", 15000);
    await tv.js("document.querySelector('[data-section=contentDiscovery]').click()");
    await tv.until("document.querySelector('[data-focus-key=\"watchParty:open\"]')", 5000);
    await tv.shot(`w0-settings-${tv === host ? "host" : "guest"}`);
    await tv.js("document.querySelector('[data-focus-key=\"watchParty:open\"]').click()");
    await tv.until("(document.querySelector('#watchParty .su-row')||{}).offsetWidth", 10000);
  };
  const choose = async (tv, where, words) => {
    for (let i = 0; i < 8; i += 1) {
      if (words.test(await text(tv, `${where} .su-row.on`)())) return tv.key("ok");
      await tv.key("down", 1, 120);
    }
    throw new Error(`no choice ${words}: ${await text(tv, where)()}`);
  };
  try {
    await Promise.all([home(host), home(guest)]);

    // The host opens a film and starts a party from the player.
    await host.key("right");
    await host.wait(400);
    await host.key("ok");
    await until("the host's film plays", film(host), (now) => now?.at > 1, 25000);
    await host.wait(1500);
    await host.key("ok");
    await host.wait(800);
    for (let i = 0; i < 3; i += 1) await host.key("down", 1, 200);
    for (let i = 0; i < 8 && !/party/.test(await host.js("(document.querySelector('.player-pause-deck .focused')||{dataset:{}}).dataset.pauseKey||''")); i += 1) await host.key("right", 1, 200);
    await host.shot("w1-choices");
    await host.key("ok");
    await until("the panel opens over the film", text(host, ".pa-panel"), (now) => /Watch party/i.test(now));
    await host.shot("w2-panel");
    await host.key("ok");
    const room = String(await until("a party has a code", text(host, ".pa-panel .su-party-code"), (now) => /^[A-Z2-9]{3} [A-Z2-9]{3}$/.test(now))).replace(" ", "");
    await until("the host is in it", text(host, ".pa-members"), (now) => /Sam/.test(now));
    await host.shot("w3-room");

    // The guest types a wrong code, then the right one, with the remote.
    await partyPage(guest);
    await guest.wait(500);
    await guest.shot("w4-start");
    await choose(guest, "#watchParty", /join/i);
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let at = 0;
    for (const letter of room) {
      const to = letters.indexOf(letter);
      const down = Math.floor(to / 8) - Math.floor(at / 8);
      const right = (to % 8) - (at % 8);
      if (down) await guest.key(down > 0 ? "down" : "up", Math.abs(down), 60);
      if (right) await guest.key(right > 0 ? "right" : "left", Math.abs(right), 60);
      if (letter === room[5]) await guest.shot("w5-code");
      await guest.key("ok", 1, 100);
      at = to;
    }
    await until("the host sees the guest", text(host, ".pa-members"), (now) => /Pim/.test(now));
    await until("the guest is taken to the title", shows(guest), (now) => /stream|player/.test(now));
    await guest.wait(2500);
    await guest.shot("w6-sources");
    await until("the host's source is marked", text(guest, ".stream-route-party-source"), (now) => /same/i.test(now));
    if (!(await film(guest)())) await guest.key("ok");
    await until("the guest's film plays", film(guest), (now) => now?.at > 0.5, 25000);
    await host.key("back", 1, 600);
    if ((await film(host)()).paused) {
      await until("the host paused, so the guest does", film(guest), (now) => now?.paused);
      await host.key("play", 1, 300);
    }
    await until("both play, less than 0.7 s apart", apart, near, 25000);
    await guest.wait(3000);
    check("and stay so", near(await apart()), JSON.stringify(await apart()));
    await Promise.all([host.shot("w7-host"), guest.shot("w7-guest")]);

    await host.key("pause", 1, 300);
    await until("a pause holds the guest too", film(guest), (now) => now.paused);
    await guest.shot("w8-paused");
    await host.key("play", 1, 300);
    await until("and both go on", apart, near);
    const before = (await film(host)()).at;
    await host.key("right", 3, 200);
    await host.key("ok", 1, 300);
    if ((await film(host)()).paused) await host.key("play", 1, 300);
    await until("after a jump they are together again", apart, (now) => near(now) && now.host.at > before + 10, 25000);

    // The line is lost and comes back.
    relay.drop();
    await until("a lost relay is found again", text(host, "#playerPartyPill"), (now) => !/reconnect/i.test(now), 30000);
    await host.wait(3000);
    await until("still together", apart, near, 25000);

    // The guest leaves the player, sees the party on its page, and the host ends it.
    await partyPage(guest);
    await until("the page shows the party", text(guest, "#watchParty"), (now) => now.replace(/ /g, "").includes(room) && /Sam/.test(now));
    await guest.wait(100);
    check("no old menu slides over it", !(await guest.js("!!document.querySelector('.nuvio-sidebar-exit-layer')")));
    await guest.shot("w9-room");
    await partyPage(host);
    await until("two pictures to invite a phone", () => host.js("document.querySelectorAll('#watchParty .pa-invite img').length"), (now) => now === 2);
    await host.shot("w10-host-page");
    await choose(host, "#watchParty", /^End/i);
    await until("the guest hears it is over", text(guest, "#watchParty"), (now) => /ended/i.test(now) && !now.replace(/ /g, "").includes(room));
    await guest.shot("w11-ended");
    const said = relay.texts.join("\n");
    // Words long enough not to turn up by chance in what is encrypted, in the open and as base64.
    const words = ["Nine Winters", "tt9200001", "film.mp4", "Test.Film", room, "position", '"Sam"', '"Pim"'];
    const found = words.filter((word) => said.includes(word) || [0, 1, 2].some((shift) => said.includes(Buffer.from("x".repeat(shift) + word).toString("base64").replace(/=+$/, "").slice(shift ? shift + 1 : 0, -1))));
    check("the relay could read nothing", !found.length, `${relay.texts.length} messages ${found} ${(said.match(/.{12}(Sam|Pim|tt9|Harbor).{12}/g) || []).join(" ; ")}`);
    console.log("the guest's TV said:", guest.logs.filter((line) => !/PluginService/.test(line)).slice(0, 9).join("\n"));
  } catch (problem) {
    await guest.shot("fail").catch(() => {});
    console.log("the guest:", await text(guest, "body")().then((now) => now.slice(0, 300)).catch(String), guest.logs.slice(0, 8).join("\n"));
    throw problem;
  } finally {
    await guest.close();
    relay.close();
  }
  if (wrong.length) throw new Error(wrong.join("; "));
};
