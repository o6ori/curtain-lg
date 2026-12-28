// Content warnings: no button without a key, a wrong key, the right one, a title's warnings, and their words.
import { openSettings, options as settings } from "./settings.mjs";

const invented = () => {
  const real = window.fetch.bind(window);
  window.dogs = [];
  window.fetch = (input, options = {}) => {
    const url = String(input.url || input);
    if (!url.startsWith("https://www.doesthedogdie.com/api/v3/")) return real(input, options);
    window.dogs.push(url.slice(37));
    const say = (body, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
    if (!JSON.stringify(options.headers).includes("goodkey")) return say({}, 401);
    if (url.includes("items?imdb=")) return say([{ id: 7, imdbId: url.split("imdb=")[1] }]);
    if (url.endsWith("items/7")) return say({ topicItemStats: [{ topicName: "a parent dies", yesSum: 9, noSum: 8 }, { topicName: "a dog dies", yesSum: 57, noSum: 3 }, { topicName: "there are clowns", yesSum: 1, noSum: 4 }] });
    return say([]);
  };
};
export const options = { ...settings, init: `${settings.init};(${invented})();` };

export default async (tv) => {
  const text = (where) => tv.js(`((document.querySelector(${JSON.stringify(where)})||{}).innerText||'').replace(/\\s+/g,' ')`);
  const must = (name, right, now = "") => {
    console.log(right ? "ok " : "BAD", name, "|", String(now).slice(0, 240));
    if (!right) throw new Error(name);
  };
  const title = async () => {
    // Off the menu, onto a streaming service, then its first show.
    if (await tv.js("!!document.querySelector('.cp-menu-item.focused')")) await tv.key("down", 1, 600);
    await tv.key("down", 1, 600);
    const there = "(document.querySelector('.series-detail-actions')||{}).offsetWidth";
    for (let i = 0; i < 3 && !(await tv.js(there)); i += 1) await tv.key("ok", 1, 4000);
    await tv.until(there, 8000);
    await tv.wait(1200);
  };
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 25000);
  await tv.wait(1000);
  await title();
  must("without a key there is no button", !(await tv.js("!!document.querySelector('[data-action=contentWarnings]')")));
  await tv.key("back", 2, 1500);
  await openSettings(tv, "playback");
  const row = "document.querySelector('[data-focus-key=\"playback:contentWarnings\"]')";
  if (!(await tv.js(`!!${row}`))) {
    await tv.js("document.querySelector('[data-focus-key=\"playback:toggle:interface\"]').click()");
    console.log("rows:", await tv.js("[...document.querySelectorAll('[data-focus-key]')].map(n=>n.dataset.focusKey).join(' ')"));
  }
  await tv.until(row, 5000);
  const type = async (key) => {
    await tv.js(`${row}.click()`);
    await tv.wait(700);
    await tv.type(key);
    await tv.shot(`w0-${key}`);
    await tv.key("ok", 1, 1500);
  };
  await type("badkey");
  must("a wrong key is refused", /did not accept/.test(await text("body")));
  await tv.key("back", 1, 900);
  if (!(await tv.js(`!!${row}`))) throw new Error("Back left the page: " + (await text("body")));
  await type("goodkey");
  must("the right one is kept", /••••/.test(await tv.js(`${row}.innerText`)), await tv.js(`${row}.innerText`));
  await tv.shot("w1-settings");
  // The key is still there after a restart.
  await tv.wait(1000);
  await tv.open("/blank.html");
  await tv.wait(500);
  await tv.open();
  await tv.until("[...document.querySelectorAll('.cp-menu-item')].some((item) => item.offsetWidth)", 15000);
  await tv.wait(800);
  await tv.js("[...document.querySelectorAll('.cp-menu-item[data-route=home]')].find((item) => item.offsetWidth).click()");
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 25000);
  await tv.wait(1000);
  await title();
  must("now the title has a button", await tv.js("!!document.querySelector('[data-action=contentWarnings]')"));
  for (let i = 0; i < 8 && !(await tv.js("!!document.querySelector('[data-action=contentWarnings].focused')")); i += 1) await tv.key("right", 1, 250);
  await tv.shot("w2-button");
  await tv.key("ok", 1, 1500);
  const said = await text(".nuvio-dialog-panel");
  must("it shows what most agree on, first", /A dog dies 57 of 60 viewers A parent dies 9 of 17 viewers/.test(said) && !/clowns/.test(said) && said.includes("Powered by DoesTheDogDie.com"), said);
  await tv.shot("w3-warnings");
  await tv.key("back", 1, 700);
  must("Back closes it, on the button", await tv.js("!document.querySelector('.nuvio-dialog-panel')&&!!document.querySelector('[data-action=contentWarnings].focused')"));
  console.log("asked:", await tv.js("window.dogs.join(' ')"));
};
