// Every settings page, one picture each. Fails if a page offers something Curtain does without.
export { options } from "./walk.mjs";
const GONE =
  /media servers|usenet|plugins|p2p|torrent|support curtain|watch party|nuvio (tv|account)/i;
export default async (tv) => {
  await tv.open();
  await tv.wait(3500);
  await tv.key("left", 1, 900);
  await tv.key("down", 2);
  await tv.key("ok");
  await tv.wait(2500);
  for (let i = 0; i < 11; i += 1) {
    await tv.shot(`s${String(i).padStart(2, "0")}`);
    const page = await tv.js("document.body.innerText.replace(/\\n+/g,' / ')");
    console.log(i, page.slice(150, 420));
    if (GONE.test(page)) throw new Error(`page ${i} still offers ${page.match(GONE)[0]}`);
    await tv.key("down", 1);
    await tv.wait(700);
  }
};
