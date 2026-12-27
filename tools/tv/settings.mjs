// Every settings page, one picture each, also those behind More. Fails if a page offers something Curtain does without.
import { options as curtain } from "./curtain.mjs";

export const options = { ...curtain, init: `${curtain.init};localStorage.setItem("curtainFirstRun",'"over"');` };
const BEHIND_MORE = ["forYou", "trakt", "advanced", "backup", "report", "about"];
/** From a page with the top menu to the settings page [section], also one behind More. */
export async function openSettings(tv, section) {
  for (let i = 0; i < 16 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused')")); i += 1) await tv.key("up", 1, 250);
  for (let i = 0; i < 8 && !(await tv.js("!!document.querySelector('.cp-menu-item.focused[data-route=settings]')")); i += 1) await tv.key("right", 1, 200);
  await tv.key("ok");
  await tv.until("document.querySelector('[data-section]')", 15000);
  const behind = BEHIND_MORE.includes(section);
  await tv.js(`document.querySelector('[data-section="${behind ? "more" : section}"]').click()`);
  await tv.wait(700);
  if (behind) await tv.js(`document.querySelector('[data-focus-key="more:${section}"]').click()`);
  await tv.wait(700);
}
const GONE = /media servers|usenet|plugins|p2p|torrent|support curtain|nuvio (tv|account)|nuvio\.tv/i;
export default async (tv) => {
  const look = async (name) => {
    await tv.wait(700);
    await tv.shot(name);
    const page = await tv.js("document.body.innerText.replace(/\\n+/g,' / ')");
    console.log(name, page.slice(100, 520));
    if (GONE.test(page)) throw new Error(`${name} still offers ${page.match(GONE)[0]}`);
    if (/\b(lg|settings|backup|report|scout)_[a-z_]+/.test(page.replace(/settings_[a-z_]+ \/|settings_backup_restore/g, ""))) throw new Error(`${name} misses a text`);
  };
  await tv.open();
  await tv.wait(3500);
  await openSettings(tv, "account");
  const pages = await tv.js("document.querySelectorAll('.settings-nav-item').length");
  for (let i = 0; i < pages; i += 1) {
    await look(`s${i}`);
    if (i < pages - 1) await tv.key("down", 1);
  }
  console.log(pages, "pages; the last one is More:", await tv.js("document.querySelector('.settings-nav-item.selected').innerText"));
  await tv.key("right", 1, 600);
  const rows = await tv.js("document.querySelectorAll('[data-focus-key^=\"more:\"]').length");
  console.log(rows, "rows behind More");
  for (let i = 0; i < 6; i += 1) {
    await tv.key("ok", 1, 900);
    await look(`m${i}`);
    await tv.key("down", 12, 60);
    await look(`m${i}-end`);
    await tv.key("back", 1, 900);
    if (i < 5) await tv.key("down", 1, 300);
  }
  await look("more-again");
};
