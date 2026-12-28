// Friends and invites of two TVs over a relay on this machine: ask, accept, invite, take back, an invite that waited, another profile, remove.
import path from "node:path";
import { options as curtain } from "./curtain.mjs";
import { openRelay } from "./relay.mjs";
import { openTv } from "./tv.mjs";

const engine = process.argv[2];
const relay = await openRelay();
const starting = (name) => ({
  ...curtain,
  init: `${curtain.init};window.__CURTAIN_TEST_RELAYS__=["${relay.url}"];if(!localStorage.getItem("profiles"))localStorage.setItem("profiles",'[{"id":"1","name":"${name}","isPrimary":true,"avatarColorHex":"#1E88E5"},{"id":"2","name":"${name} two","avatarColorHex":"#E53935"}]');`
});
export const options = starting("Sam");

export default async (host) => {
  const wrong = [];
  const guest = await openTv(engine, path.join("/tmp/tv", `friends2-${engine}`), starting("Pim"));
  const until = async (name, look, right, ms = 15000) => {
    const end = Date.now() + ms;
    let now = await look().catch(String);
    while (!right(now) && Date.now() < end) {
      await host.wait(200);
      now = await look().catch(String);
    }
    if (!right(now)) wrong.push(name);
    console.log(right(now) ? "ok " : "BAD", name, "|", String(now ?? "").slice(0, 260));
    return now;
  };
  const text = (tv, where) => () => tv.js(`((document.querySelector('${where}')||{}).innerText||'').replace(/\\s+/g,' ')`);
  const popup = (tv) => text(tv, ".nuvio-dialog-panel");
  const home = async (tv) => {
    await tv.open();
    await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 25000);
    await tv.wait(800);
  };
  const partyPage = async (tv) => {
    for (let i = 0; i < 8 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused')")); i += 1) await tv.key("up", 1, 250);
    for (let i = 0; i < 8 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused[data-route=settings]')")); i += 1) await tv.key("right", 1, 200);
    await tv.key("ok");
    await tv.until("document.querySelector('[data-section=contentDiscovery]')", 15000);
    await tv.js("document.querySelector('[data-section=contentDiscovery]').click()");
    await tv.until("document.querySelector('[data-focus-key=\"watchParty:open\"]')", 5000);
    await tv.js("document.querySelector('[data-focus-key=\"watchParty:open\"]').click()");
    await tv.until("(document.querySelector('#watchParty .su-row')||{}).offsetWidth", 10000);
  };
  const choose = async (tv, words) => {
    for (let i = 0; i < 9; i += 1) await tv.key("up", 1, 40);
    for (let i = 0; i < 12; i += 1) {
      if (words.test(await text(tv, "#watchParty .su-row.on")())) return tv.key("ok");
      await tv.key("down", 1, 120);
    }
    throw new Error(`no choice ${words}: ${await text(tv, "#watchParty")()}`);
  };
  const type = async (tv, code) => {
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let at = 0;
    for (const letter of code) {
      const to = letters.indexOf(letter);
      const down = Math.floor(to / 8) - Math.floor(at / 8);
      const right = (to % 8) - (at % 8);
      if (down) await tv.key(down > 0 ? "down" : "up", Math.abs(down), 60);
      if (right) await tv.key(right > 0 ? "right" : "left", Math.abs(right), 60);
      await tv.key("ok", 1, 100);
      at = to;
    }
  };
  try {
    await Promise.all([home(host), home(guest)]);
    await Promise.all([partyPage(host), partyPage(guest)]);
    if (relay.texts.length) wrong.push("a relay was asked before anybody has a friend");
    await until("without friends the page says how to get one", text(host, "#watchParty"), (now) => /member list/i.test(now));
    await choose(host, /start/i);
    const code = String(await until("a party has a code", text(host, ".su-party-code"), (now) => /^[A-Z2-9]{3} [A-Z2-9]{3}$/.test(now))).replace(" ", "");
    await choose(guest, /join/i);
    await type(guest, code);
    await until("the guest can add the host", text(guest, "#watchParty"), (now) => /Add as friend: Sam/.test(now));
    await choose(guest, /Add as friend/);
    await until("the host is asked", popup(host), (now) => /Add Pim as a friend/.test(now));
    await host.wait(700);
    await host.shot("f1-request");
    await until("the guest sees it was asked", text(guest, "#watchParty"), (now) => /Asked/.test(now));
    await host.key("ok");
    await until("the host's note says so", text(host, "#partyToast"), (now) => /Pim is now your friend/.test(now));
    await until("and the guest's", text(guest, "#partyToast"), (now) => /Sam is now your friend/.test(now));
    await until("both are friends, so nobody is left to add", text(guest, "#watchParty"), (now) => !/Add as friend/.test(now) && /All friends/.test(now));
    await host.shot("f2-room");

    // The party ends; the guest invites the host to a new one, without a code.
    await choose(host, /^End/i);
    await until("the friend is on the page", text(host, "#watchParty"), (now) => /Invite: Pim/.test(now) && /last together/.test(now));
    await until("the party is over at the guest's", text(guest, "#watchParty"), (now) => /Invite: Sam/.test(now) && !/In the party/i.test(now));
    await host.shot("f3-friend");
    await choose(guest, /Invite: Sam/);
    await until("the invite arrives", popup(host), (now) => /Pim invites you to watch/.test(now));
    await until("and can be taken back", text(guest, "#watchParty"), (now) => /Cancel invite: Sam/.test(now));
    await host.wait(700);
    await host.shot("f4-invite");
    await choose(guest, /Cancel invite/);
    await until("taken back, it goes away", popup(host), (now) => !now);
    await choose(guest, /Invite: Sam/);
    await until("the second invite arrives", popup(host), (now) => /invites you/.test(now));
    await host.wait(700);
    await host.key("ok");
    await until("joined without a code", text(guest, ".pa-members"), (now) => /Sam/.test(now) && /Pim/.test(now));
    await until("the guest is the host there", text(host, "#watchParty"), (now) => /Pim/.test(now) && /Leave/i.test(now));
    await choose(guest, /^End/i);

    // The host's TV is off when the invite is sent, and starts as another profile.
    await host.open("/blank.html").catch(() => {});
    await host.wait(500);
    await choose(guest, /Invite: Sam/);
    await until("sent while the other TV is off", text(guest, "#watchParty"), (now) => /Cancel invite: Sam/.test(now));
    await host.open();
    await host.until("document.querySelectorAll('.cp-card.drawn').length > 5", 25000);
    await until("the invite waited", popup(host), (now) => /Pim invites you/.test(now), 20000);
    await host.wait(700);
    await host.key("back");
    await until("Back means not now", popup(host), (now) => !now);
    await host.wait(1500);
    await until("and it stays away", popup(host), (now) => !now);
    await host.js("(()=>{localStorage.setItem('activeProfileId',JSON.stringify('2'));location.reload()})()");
    await host.wait(1000);
    await host.until("document.querySelectorAll('.cp-card.drawn').length > 5", 25000);
    await host.wait(3000);
    await choose(guest, /Cancel invite/);
    await choose(guest, /Invite: Sam/);
    await until("an invite for another profile says so", popup(host), (now) => /Pim invites Sam to watch/.test(now) && /Join as Sam/.test(now));
    await host.wait(700);
    await host.shot("f5-other-profile");
    await host.key("ok");
    await until("it opens that profile and joins", text(guest, ".pa-members"), (now) => /Sam/.test(now) && !/Sam two/.test(now), 20000);
    console.log("the profile now:", await host.js("localStorage.getItem('activeProfileId')"));

    await choose(guest, /All friends/);
    await choose(guest, /Remove friends/);
    await guest.shot("f6-remove");
    await choose(guest, /Remove: Sam/);
    await until("asks before it removes", popup(guest), (now) => /Remove Sam/.test(now));
    await guest.wait(500);
    await guest.key("right");
    await guest.key("ok");
    await until("the friend is gone", text(guest, "#watchParty"), (now) => !/Remove: Sam|Invite: Sam/.test(now) && /Add as friend: Sam/.test(now));
    const said = relay.texts.join("\n");
    if (/Sam|Pim/.test(said)) wrong.push("the relay could read a name");
  } catch (problem) {
    await guest.shot("fail").catch(() => {});
    console.log("the guest:", await text(guest, "body")().then((now) => now.slice(0, 400)).catch(String), guest.logs.filter((line) => !/PluginService/.test(line)).slice(0, 8).join("\n"));
    throw problem;
  } finally {
    await guest.close();
    relay.close();
  }
  if (wrong.length) throw new Error(wrong.join("; "));
};
