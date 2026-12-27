// The ids for Trakt and Simkl and AniList's code typed on the phone, each service's row in the settings, and private viewing.
import { options as curtain } from "./curtain.mjs";
import { openSettings } from "./settings.mjs";
import { options as setup, startHelpers } from "./setup.mjs";

const ID = "app-id-of-this-tv-000001";
const TOKEN = "t".repeat(60);
const json = (body, status = 200) => ({ type: "application/json", status, body: JSON.stringify(body) });

export const options = {
  init: `${setup.init};${curtain.init};localStorage.setItem("curtainFirstRun",'"over"');`,
  outside(url) {
    if (url.startsWith("https://api.trakt.tv/oauth/device/code")) return json({ device_code: "d", user_code: "TRAKT123", verification_url: "https://trakt.tv/activate", expires_in: 600, interval: 5 });
    if (url.startsWith("https://api.trakt.tv/oauth/device/token")) return json({}, 400);
    if (url.startsWith("https://api.trakt.tv/")) return json([]);
    if (url.startsWith("https://api.simkl.com/oauth/pin")) return json({ result: url.includes(ID) ? "OK" : "KO", user_code: "SIMKL", verification_url: "https://simkl.com/pin", expires_in: 900, interval: 5 });
    if (url.startsWith("https://api.simkl.com/")) return json([]);
    if (url.startsWith("https://graphql.anilist.co")) return json({ data: { Viewer: { id: 1, name: "mika" } } });
    return curtain.outside(url);
  }
};

export default async (tv) => {
  const helpers = await startHelpers();
  const wrong = [];
  const check = (name, right, now) => {
    if (!right) wrong.push(name);
    console.log(right ? "ok " : "BAD", name, "|", String(now).slice(0, 300));
  };
  const text = () => tv.js("document.body.innerText.replace(/\\s+/g,' ')");
  const shows = async (name, expect, ms = 6000) => {
    const end = Date.now() + ms;
    let now = await text();
    while (!expect.test(now) && Date.now() < end) {
      await tv.wait(200);
      now = await text();
    }
    check(name, expect.test(now), now.match(expect)?.[0] || now);
  };
  const press = async (key) => {
    const there = await tv.js(`(()=>{const n=document.querySelector('[data-focus-key="${key}"]');if(!n)return false;n.click();return true})()`);
    check(`there is ${key}`, there, there);
    await tv.wait(700);
  };
  try {
    await tv.open();
    await tv.wait(3500);
    await openSettings(tv, "trakt");
    await shows("without ids nothing is connected", /AniList.{0,120}Not connected/);
    // Trakt without an id: the phone page for it, then the code by itself.
    await press("tracking:trakt");
    await tv.until("document.querySelector('.su-code')", 15000);
    await tv.shot("t0-trakt-id");
    const first = await tv.js("document.querySelector('.su-address').textContent");
    const only = await (await fetch(first)).text();
    check("the phone asks for Trakt alone", /id="trakt"/.test(only) && !/id="simkl"/.test(only) && !/id="tmdb"/.test(only), only.length);
    const taken = await (await fetch(new URL("api/trakt", first), { method: "POST", body: JSON.stringify({ value: ID }) })).text();
    check("the id is taken", /SAVED/.test(taken), taken);
    await shows("Trakt's code follows by itself", /TRAKT123/, 15000);
    await tv.wait(800);
    await tv.shot("t0-trakt-code");
    check("the remote stands on Cancel", /traktCancel/.test(await tv.js("(document.querySelector('.settings-content-focusable.focused')||{dataset:{}}).dataset.focusKey")), "");
    await press("tracking:traktCancel");
    await press("tracking:simkl");
    await tv.until("document.querySelector('.su-code')", 15000);
    await tv.key("back");
    await tv.wait(1500);
    await shows("back without an id is Tracking again", /Simkl/);
    await press("tracking:anilist");
    await shows("how to connect", /phone/i);
    await tv.shot("t1-anilist-how");
    await tv.js("[...document.querySelectorAll('[data-dialog-option-id]')][0].click()");
    await tv.until("document.querySelector('.su-code')", 15000);
    const page = await tv.js("document.querySelector('.su-address').textContent");
    const ask = async (path, value) => (await fetch(new URL(`api/${path}`, page), value === undefined ? undefined : { method: "POST", body: JSON.stringify({ value }) })).json();
    const html = await (await fetch(page)).text();
    check("the phone's page has all three", /anilist-open/.test(html) && /id="trakt"/.test(html) && /id="simkl"/.test(html), html.length);
    for (const [path, value, expect] of [["trakt", "abc", "WRONG_SHAPE"], ["trakt", ID, "SAVED"], ["simkl", "another-id-0000000001", "REFUSED"], ["simkl", ID, "SAVED"], ["anilist", "abc", "WRONG_SHAPE"], ["anilist", TOKEN, "SAVED"]]) {
      const answer = JSON.stringify(await ask(path, value));
      check(`${path} ${value.slice(0, 7)}`, answer.includes(expect), answer);
    }
    const state = JSON.stringify(await ask("state"));
    check("the page knows, but does not say them", /"trakt","simkl","anilist"/.test(state) && !state.includes(ID), state);
    check("the token is not kept in plain", !(await tv.js("JSON.stringify(localStorage)")).includes(TOKEN), "");
    await tv.wait(500);
    await tv.shot("t2-news");
    await tv.key("ok");
    await tv.wait(5000);
    await openSettings(tv, "trakt");
    await shows("AniList is connected", /Signed in as mika|mika/);
    await tv.shot("t3-tracking");
    await press("tracking:trakt");
    await shows("Trakt gives a code", /TRAKT123/);
    await tv.shot("t4-trakt");
    await press("tracking:anilist");
    await tv.shot("t5-anilist");
    await tv.js("[...document.querySelectorAll('[data-dialog-option-id]')].pop().click()");
    await shows("signed out of AniList", /AniList.{0,120}Not connected/);

    await tv.js("document.querySelector('[data-section=\"profiles\"]').click()");
    await tv.wait(900);
    await press("profiles:private");
    check("private viewing is on", (await tv.js("localStorage.getItem('privateViewing')")) === '["1"]', await tv.js("localStorage.getItem('privateViewing')"));
    await tv.shot("t6-private");
    await tv.js("history.back()");
    await tv.wait(3000);
    check("the menu says so", await tv.js("[...document.querySelectorAll('.cp-private')].some(n=>n.offsetWidth)"), "");
    await tv.shot("t7-menu");
  } finally {
    helpers.kill();
  }
  if (wrong.length) throw new Error(`wrong: ${wrong.join(", ")}`);
};
