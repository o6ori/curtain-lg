// The add-ons page: one typed on the TV, the list, a phone that changes it. Then a copy of the TV to a phone and back.
// Needs the packaged app, as setup.mjs does.
import { openSettings, options as settings } from "./settings.mjs";
import { options as setup, startHelpers } from "./setup.mjs";

export const options = { ...settings, init: `${setup.init};${settings.init}` };

export default async (tv) => {
  const helpers = await startHelpers();
  const wrong = [];
  const check = (name, right, now) => {
    if (!right) wrong.push(name);
    console.log(right ? "ok " : "BAD", name, "|", String(now).slice(0, 400));
  };
  const text = () => tv.js("[...document.querySelectorAll('.screen')].filter(n=>n.offsetWidth).map(n=>n.innerText).join(' ').replace(/\\s+/g,' ')");
  const shows = async (name, expect, ms = 8000) => {
    const end = Date.now() + ms;
    let now = await text();
    while (!expect.test(now) && Date.now() < end) {
      await tv.wait(200);
      now = await text();
    }
    check(name, expect.test(now), now.match(expect)?.[0] || now);
  };
  const click = (selector) => tv.js(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const focused = () => tv.js("(n=>n&&(n.getAttribute('aria-label')||n.innerText||n.className))(document.querySelector('.addons-focusable.focused'))");
  const urls = () => tv.js("localStorage.getItem('installedAddonUrls')||''");
  const phone = async (selector) => {
    await tv.until(`document.querySelector('${selector}')`, 15000);
    const page = await tv.js(`document.querySelector('${selector}').textContent`);
    const ask = async (path, body) => (await fetch(new URL(`api/${path}`, page), body ? { method: "POST", body: JSON.stringify(body) } : undefined)).json();
    return { page, ask, html: await (await fetch(page)).text() };
  };
  try {
    await tv.open();
    await tv.wait(3500);
    await openSettings(tv, "contentDiscovery");
    await tv.shot("a0-row");
    await click('[data-focus-key="contentDiscovery:addons"]');
    await shows("the page", /Installed/);
    await tv.wait(1000);
    await tv.shot("a1-page");
    check("nothing leads to Nuvio", !/nuvio/i.test(await tv.js("document.querySelector('#plugin').innerHTML")), "");

    await tv.key("ok");
    check("the field takes text", await tv.js("document.activeElement.tagName") === "INPUT", "");
    await tv.type("nonsense");
    await tv.key("ok");
    await shows("nonsense is refused", /not an address/);
    await tv.key("left");
    await tv.key("ok");
    await tv.js("document.activeElement.value='';document.activeElement.oninput()");
    await tv.type(`${tv.base}/fx/second/manifest.json`);
    await tv.wait(300);
    await tv.shot("a2-typed");
    await tv.key("ok");
    await shows("a typed address is added", /was added|added/i);
    await tv.wait(800);
    check("both are kept", (await urls()).includes("second"), await urls());
    await tv.shot("a3-added");

    await tv.key("down", 3);
    check("the first addon's switch", /able/i.test(await focused()), await focused());
    await tv.key("ok");
    await shows("switched off", /Disabled/i);
    await tv.shot("a4-off");
    await tv.key("ok");
    await tv.wait(800);
    check("on again", !/Disabled/i.test(await text()), "");
    await tv.key("down");
    await tv.key("right", 2);
    check("the bin", /delete|remove/i.test(await focused()), await focused());
    await tv.key("ok");
    await shows("asks first", /\?/);
    await tv.shot("a5-ask");
    await tv.key("back");
    check("back answers no", (await urls()).includes("second"), "");
    await tv.key("left");
    await tv.key("ok");
    await tv.wait(1200);
    await shows("the order page", /Add-on order/);
    await tv.shot("a6-order");
    await tv.key("back");
    await tv.wait(1200);
    check("back lands on the add-on it left", await tv.js("Number((document.querySelector('.addons-focusable.focused')||{dataset:{}}).dataset.row) > 1"), "");

    await tv.key("up", 8, 200);
    await tv.key("down", 1);
    await tv.key("ok");
    const { ask, html } = await phone(".su-address");
    await tv.shot("a7-phone");
    check("only the addons on the phone", /id="manage"/.test(html) && !/id="tmdb"/.test(html), html.length);
    const list = (await ask("addons")).addons;
    check("names, no addresses", list.length === 2 && !JSON.stringify(list).includes("http"), JSON.stringify(list));
    const before = await urls();
    check("another name is refused", !(await ask("addons", { at: 1, name: "Other", change: "remove" })).done, "");
    check("up", (await ask("addons", { at: 1, name: list[1].name, change: "up" })).done, "");
    check("the order changed", (await urls()) !== before, await urls());
    check("off", (await ask("addons", { at: 0, name: list[1].name, change: "off" })).done && !(await ask("addons")).addons[0].on, "");
    check("removed", (await ask("addons", { at: 0, name: list[1].name, change: "remove" })).done && !(await urls()).includes("second"), await urls());
    await tv.key("back");
    await tv.wait(1200);
    await tv.shot("a8-after");

    // A copy: saved on the TV, taken to the phone, something changed, and the phone's put back.
    await tv.js("location.hash='#home'");
    await tv.wait(3000);
    await openSettings(tv, "backup");
    await click('[data-focus-key="backup:now"]');
    await shows("a copy on the TV", /20\d\d/);
    await tv.shot("b1-backup");
    await tv.js("localStorage.setItem('walkMark','before')");
    await click('[data-focus-key="backup:save"]');
    const address = await tv.until("[...document.querySelectorAll('.screen *, body *')].some(n=>!n.children.length&&/^http:\\/\\/[\\d.]+:/.test(n.textContent.trim()))", 15000).then(() =>
      tv.js("[...document.querySelectorAll('body *')].find(n=>!n.children.length&&/^http:\\/\\/[\\d.]+:/.test(n.textContent.trim())).textContent.trim()")
    );
    await tv.shot("b2-save");
    const saving = await (await fetch(address)).text();
    check("the page to save with", /Blob/.test(saving), saving.length);
    const call = async (page, body) => (await fetch(new URL("api/copy", page), body ? { method: "POST", body: JSON.stringify(body) } : undefined)).json();
    const { pieces, name } = await call(address);
    let copy = "";
    for (let at = 0; at < pieces; at += 1) copy += (await call(address, { at })).text;
    check("the whole copy", JSON.parse(copy).values.walkMark === "before" && !/access_token/.test(copy), `${name} ${copy.length}`);
    await tv.key("back");
    await tv.wait(600);
    await tv.js("localStorage.setItem('walkMark','after')");
    await click('[data-focus-key="backup:take"]');
    await tv.wait(2500);
    const back = await tv.js("[...document.querySelectorAll('body *')].find(n=>!n.children.length&&/^http:\\/\\/[\\d.]+:/.test(n.textContent.trim())).textContent.trim()");
    check("another file is refused", (await call(back, { at: 0, pieces: 1, text: "{}" })).answer === "WRONG", "");
    const size = 200_000;
    const count = Math.ceil(copy.length / size);
    let answer;
    for (let at = 0; at < count; at += 1) answer = (await call(back, { at, pieces: count, text: copy.slice(at * size, (at + 1) * size) })).answer;
    check("the copy is taken", answer === "TAKEN", answer);
    await tv.wait(2500);
    await tv.shot("b3-ask");
    await tv.js("[...document.querySelectorAll('[data-dialog-option-id]')].find(n=>n.dataset.dialogOptionId==='yes').click()");
    await tv.wait(7000);
    check("it is back as it was", (await tv.js("localStorage.getItem('walkMark')")) === "before", await tv.js("localStorage.getItem('walkMark')"));
    await tv.shot("b4-again");
    await tv.wait(3000);
    await openSettings(tv, "report");
    await click('[data-focus-key="report:phone"]');
    await tv.wait(2500);
    const report = await tv.js("[...document.querySelectorAll('body *')].find(n=>!n.children.length&&/^http:\\/\\/[\\d.]+:/.test(n.textContent.trim())).textContent.trim()");
    const words = (await (await fetch(report)).text()).replace(/<(style|script)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    check("a report without addresses", /0\.\d\.\d/.test(words) && !/https?:\/\//.test(words), words);
    await tv.shot("b5-report");
  } finally {
    helpers.kill();
  }
  if (wrong.length) throw new Error(`wrong: ${wrong.join(", ")}`);
};
