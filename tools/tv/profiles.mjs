// Profiles: PINs, an age limit, the kids lock before pages and before a title, and a forgotten PIN taken away by phone.
import { createRequire } from "node:module";
import { options as curtain } from "./curtain.mjs";
import { options as setup } from "./setup.mjs";

const { createPluginHttpServer } = createRequire(import.meta.url)("../../services/plugin-http.cjs");
const PORT = 2780 + (Number(process.argv[2]) % 40);
const KEY = "debrid-key-of-the-parents-0001";

const made = (key) => {
  if (localStorage.getItem("madeProfiles")) return;
  localStorage.setItem("madeProfiles", "1");
  const put = (name, value) => localStorage.setItem(name, JSON.stringify(value));
  put("curtainFirstRun", "over");
  put("profiles", [{ id: "1", name: "Sam", isPrimary: true, avatarColorHex: "#1E88E5" }, { id: "2", name: "Pim", avatarColorHex: "#E53935", usesPrimaryAddons: true, usesPrimaryPlugins: true }]);
  put("debridSettings", { allDebridApiKey: key });
  // Harbor Lights is rated R by the stand-in, and half watched on the child's profile.
  put("watchProgressItems", JSON.parse(localStorage.getItem("watchProgressItems") || "[]").map((one) => ({ ...one, profileId: "2" })));
};

export const options = {
  init: `${setup.init.replace(/"port":\d+/, `"port":${PORT}`)};${curtain.init};(${made})(${JSON.stringify(KEY)});`,
  outside(url) {
    const at = new URL(url);
    const id = Number(at.pathname.match(/\/(?:movie|tv)\/(\d+)\/(?:release_dates|content_ratings)$/)?.[1]);
    if (!id) return curtain.outside(url);
    const certification = ["R", "PG", "G", "PG-13"][id % 4];
    const results = at.pathname.endsWith("release_dates")
      ? [{ iso_3166_1: "US", release_dates: [{ certification }] }]
      : [{ iso_3166_1: "US", rating: { R: "TV-MA", PG: "TV-PG", G: "TV-Y", "PG-13": "TV-14" }[certification] }];
    return { type: "application/json", body: JSON.stringify({ id, results }) };
  }
};

const where = `(()=>{const seen=n=>n&&n.offsetWidth;const page=[...document.querySelectorAll('.screen')].find(seen);const dialog=[...document.querySelectorAll('.nuvio-dialog-title')].pop();
  const sub=[...document.querySelectorAll('.nuvio-dialog-subtitle')].pop();
  const on=[...document.querySelectorAll('.nuvio-dialog-button.focused,.pin-pad .focused')].pop()||document.querySelector('.profile-pin-key.focused,.profile-card.focused,.cp-menu-item.focused,.cp-title.on .cp-name')||document.querySelector('.focused');
  return '#'+(page?page.id:'')+' '+(dialog?'['+dialog.textContent+'] ('+(sub?sub.textContent.slice(0,120):'')+') ':'')+(on?on.className.split(' ')[0]+': '+on.textContent.replace(/\\s+/g,' ').slice(0,80):'nothing')+' ~ '+((document.querySelector('.profile-pin-heading')||{}).textContent||'')})()`;

export default async (tv) => {
  const helper = createPluginHttpServer({ port: PORT });
  if (!helper.listening) await new Promise((resolve) => helper.listen(PORT, "127.0.0.1", resolve));
  const wrong = [];
  const check = (name, right, now) => {
    if (!right) wrong.push(name);
    console.log(right ? "ok " : "BAD", name, "|", now);
  };
  const at = async (name, expect, ms = 5000) => {
    const end = Date.now() + ms;
    let now = await tv.js(where);
    while (!expect.test(now) && Date.now() < end) {
      await tv.wait(150);
      now = await tv.js(where);
    }
    check(name, expect.test(now), now);
  };
  const digit = async (one) => {
    const code = 48 + Number(one);
    for (const type of ["rawKeyDown", "keyUp"]) await tv.send("Input.dispatchKeyEvent", { type, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, key: String(one), code: `Digit${one}` });
    await tv.wait(150);
  };
  const type = async (pin) => {
    for (const one of pin) await digit(one);
    await tv.wait(500);
  };
  /** Moves down in a list of choices until [word] is on. */
  const to = async (word) => {
    for (let i = 0; i < 12 && !word.test(await tv.js("(([...document.querySelectorAll('.nuvio-dialog-button.focused')].pop())||{}).textContent||''")); i += 1) await tv.key("down", 1, 150);
  };
  const manage = async (name) => {
    for (let i = 0; i < 4 && !name.test(await tv.js("(document.querySelector('.profile-card.focused')||{}).textContent||''")); i += 1) await tv.key(i < 2 ? "right" : "left", 1, 250);
    await tv.hold("ok", 1100);
    await tv.wait(400);
  };
  const reload = async () => {
    await tv.js("location.hash='';location.reload()").catch(() => null);
    await tv.wait(1500);
  };
  try {
    await tv.open();
    await tv.until("document.querySelector('.profile-card')", 20000);
    await tv.wait(1500);
    await tv.shot("p1-pick");

    // Without a PIN on the main profile there is nothing to lock with.
    await manage(/Pim/);
    await at("choices of a profile", /Profile Options/);
    await tv.shot("p2-options");
    await to(/limit/i);
    await tv.key("ok");
    await at("limits to choose from", /Everything|All|No limit/i);
    await tv.shot("p3-limits");
    await to(/Kids/);
    await tv.key("ok");
    await tv.wait(400);
    await tv.shot("p4-needs-pin");
    check("a limit needs the main PIN", /PIN/.test(await tv.js("document.body.innerText")) && !/"limit"/.test(await tv.js("localStorage.getItem('profileGuards')||''")), "");

    await tv.wait(2700);
    await manage(/Sam/);
    await to(/PIN/);
    await tv.key("ok");
    await tv.wait(700);
    await type("1234");
    await tv.wait(400);
    await type("1234");
    await tv.wait(1200);
    await at("a PIN on the main profile", /#profileSelection profile-card/);
    check("kept on this TV", /"1":{"pin":true/.test(await tv.js("localStorage.getItem('profileGuards')||''")), await tv.js("localStorage.getItem('profileGuards')||''"));
    check("not in plain", !(await tv.js("JSON.stringify(localStorage)")).includes("1234\\\""), "");
    await tv.shot("p5-locked");

    await tv.wait(2700);
    await manage(/Pim/);
    await to(/limit/i);
    await tv.key("ok");
    await tv.wait(500);
    await to(/Kids/);
    await tv.key("ok");
    await tv.wait(500);
    await at("the main PIN is asked", /pin|key/i);
    await tv.shot("p6-ask");
    await type("9999");
    await tv.wait(600);
    await at("a wrong PIN", /Incorrect|wrong|invalid/i);
    await tv.shot("p7-wrong");
    await type("1234");
    await tv.wait(900);
    check("a kids profile", /"2":{[^}]*"limit":"kids"/.test(await tv.js("localStorage.getItem('profileGuards')||''")), await tv.js("localStorage.getItem('profileGuards')||''"));
    await tv.shot("p8-saved");

    await tv.wait(2700);
    await manage(/Pim/);
    await to(/Delete/);
    await tv.key("ok");
    await tv.wait(500);
    await at("deleting asks too", /pin|key/i);
    await tv.shot("p9-delete");
    await tv.key("back");
    await tv.wait(500);
    await at("and back", /#profileSelection profile-card/);

    await tv.key("ok");
    await tv.until("document.querySelectorAll('.cp-card.drawn').length > 3", 30000).catch(() => null);
    await tv.wait(4000);
    await tv.shot("p10-kids-home");
    const ids = await tv.js("JSON.stringify([...document.querySelectorAll('.cp-row')].map(r=>r.firstChild.textContent+': '+[...r.querySelectorAll('.cp-card')].length))");
    check("a child's Home has rows", /: [1-9]/.test(ids), ids);

    // What was half watched is rated R: it is not simply played.
    await tv.key("ok");
    await tv.wait(2500);
    await at("a title above the limit", /profile_pin|PIN|asks|Sam/i);
    await tv.shot("p11-above");
    await tv.key("back");
    await tv.wait(900);
    await at("back to Home", /#home/);
    await tv.key("back");
    await tv.wait(300);
    await tv.shot("p12-menu");
const words = await tv.js("[...document.querySelectorAll('.cp-menu-item')].filter(n=>n.offsetWidth).map(n=>n.textContent.trim()).join(' ')");
    check("no Sports for a child", /Movies/.test(words) && !/Sports/.test(words), words);
    for (let i = 0; i < 9; i += 1) await tv.key("right", 1, 150);
    await tv.key("ok");
    await tv.wait(1200);
    await at("settings ask", /Sam|PIN/);
    await tv.shot("p13-settings-ask");
    await tv.key("back");
    await tv.wait(900);
    await at("not let in", /#home/);
    if (!(await tv.js("!!document.querySelector('.cp-menu-item.focused')"))) await tv.key("back");
    for (let i = 0; i < 9; i += 1) await tv.key("right", 1, 150);
    await tv.key("ok");
    await tv.wait(1000);
    await type("1234");
    await tv.wait(1500);
    await at("let in", /#settings (?!.*\[)/);
    await tv.shot("p14-settings");
    await tv.key("back", 2, 900);

    // The PIN is lost: a key that is on the TV already takes it away.
    await reload();
    await tv.until("document.querySelector('.profile-card')", 20000);
    await tv.wait(1200);
    for (let i = 0; i < 3; i += 1) await tv.key("left", 1, 200);
    await tv.key("ok");
    await tv.wait(900);
    await at("the start asks the main PIN", /~ .*PIN/);
    await tv.key("down", 5, 200);
    await tv.shot("p15-forgot");
    await tv.key("ok");
    await tv.until("document.querySelector('.su-address')", 15000).catch(() => null);
    await tv.wait(500);
    await tv.shot("p16-phone");
    const page = await tv.js("(document.querySelector('.su-address')||{}).textContent||''");
    check("the phone's page", /^http/.test(page), page);
    const html = await (await fetch(page)).text();
    check("only this part", (html.match(/<h2>/g) || []).length === 1, (html.match(/<h2>[^<]+/g) || []).join());
    const ask = async (value, part = "pin") => {
      const answer = await fetch(new URL(`api/${part}`, page), { method: "POST", body: JSON.stringify({ value }) });
      return answer.ok ? (await answer.json()).answer : String(answer.status);
    };
    const others = await ask("0123456789abcdef0123456789abcdef", "tmdb");
    check("no other part answers", others !== "SAVED", others);
    check("another key does nothing", (await ask("some-other-key-0002")) === "REFUSED", "");
    const right = await ask(KEY);
    check("the right key", right === "PIN_REMOVED", right);
    await tv.wait(500);
    await tv.shot("p17-removed");
    const left = await tv.js("localStorage.getItem('profileGuards')||''");
    check("no PIN any more, the limit stays", !/"1":{"pin":true/.test(left) && /"limit":"kids"/.test(left), left);
    if (wrong.length) throw new Error("profiles went wrong: " + wrong.join(", "));
  } finally {
    helper.close();
    helper.closeAllConnections?.();
  }
};
