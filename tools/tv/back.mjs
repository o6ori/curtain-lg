// Back as the remote's key and as the bare step in the browser history that some TVs make of it.
import { options as looks } from "./looks.mjs";
import { openSettings } from "./settings.mjs";

export const options = looks;
const shown = "location.hash+' '+[...document.querySelectorAll('.screen')].filter((s)=>s.offsetWidth).map((s)=>s.id)";
export default async (tv) => {
  const native = async () => {
    await tv.js("history.back()");
    await tv.wait(1200);
  };
  const ways = { key: () => tv.key("back", 1, 1200), native };
  const check = async (name, code) => {
    if (!(await tv.js(`Boolean(${code})`))) throw new Error(`${name}: ${await tv.js(shown)}`);
    console.log("ok ", name);
  };
  const home = "(document.querySelector('#home')||{}).offsetWidth && document.querySelector('.cp-menu-item.selected[data-route=home], .cp-menu-item.on[data-route=home], #home .cp-card')";
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(1200);
  for (const [way, back] of Object.entries(ways)) {
    for (let i = 0; i < 3; i += 1) {
      await openSettings(tv, "account");
      await tv.key("left", 1, 300);
      for (let n = 0; n < 4 && !(await tv.js(home)); n += 1) await back();
      await check(`${way}: Home again, time ${i + 1}`, home);
    }
  }
  await tv.key("down", 1, 900);
  await tv.key("ok", 1, 3000);
  for (const [way, back] of Object.entries(ways)) {
    await tv.js("document.querySelector('[data-action=chooseSource]').click()");
    await tv.wait(3500);
    await tv.key("up", 3, 300);
    await tv.key("left", 1, 300);
    await tv.key("ok", 1, 900);
    await check(`${way}: the sort list is open`, "document.querySelector('.nuvio-dialog-backdrop')");
    await back();
    await check(`${way}: Back closes only the list`, "!document.querySelector('.nuvio-dialog-backdrop') && document.querySelector('#stream').offsetWidth");
    await back();
    await check(`${way}: the next Back closes the sources`, "!document.querySelector('#stream').offsetWidth && document.querySelector('#detail').offsetWidth");
  }
};
