// The page of a film and of a show: what is on it, further down, and back.
import { options as made } from "./curtain.mjs";
export const options = made;
const say = (tv) =>
  tv.js(`(()=>{const on=s=>[...document.querySelectorAll(s)].find(n=>n.offsetParent);const f=on('#detail .focused');return location.hash+' '+(f?(f.className+' '+f.textContent.trim().replace(/\\s+/g,' ')).slice(0,90):'-')})()`);
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000);
  await tv.wait(500);
  await tv.until("[...document.querySelectorAll('.cp-row-title')].some(n=>/Picked/.test(n.textContent))", 30000).catch((e) => console.log(e.message));
  for (const [name, right] of [["film", 2], ["show", -1]]) {
    await tv.key("back");
    await tv.key(right > 0 ? "right" : "left", Math.abs(right));
    await tv.key("ok");
    await tv.wait(2500);
    await tv.rows();
    await tv.key("ok");
    await tv.wait(3000);
    console.log(name, await say(tv));
    await tv.shot(`t1-${name}`);
    for (let i = 0; i < 4; i += 1) {
      await tv.key("down");
      await tv.wait(700);
      console.log("  down:", await say(tv));
      if (i < 3) await tv.shot(`t${i + 2}-${name}`);
    }
    await tv.key("back");
    await tv.wait(1200);
  }
};
