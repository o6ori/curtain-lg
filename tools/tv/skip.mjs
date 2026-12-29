// Tapping Right several times while a film plays is one jump, a jump into what is loaded comes at once, Left goes back.
import { options as curtain } from "./curtain.mjs";
export const options = curtain;
export default async (tv) => {
  const check = (name, right, seen = "") => {
    console.log(right ? "ok " : "BAD", name, JSON.stringify(seen));
    if (!right) process.exitCode = 1;
  };
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000);
  await tv.wait(1500);
  await tv.key("right");
  await tv.wait(500);
  await tv.key("ok");
  await tv.until("document.querySelector('video') && document.querySelector('video').currentTime > 0.5", 25000);
  // The controls that a start shows go by themselves.
  await tv.until("!document.querySelector('#playerUiRoot.controls-visible')", 15000);
  await tv.wait(500);
  const v = "document.querySelector('video')";
  const loaded = (yes) =>
    tv.js(`(()=>{const v=${v};window.__jumps=0;if(!v.__heard){v.__heard=1;v.addEventListener('seeking',()=>window.__jumps++)}
      Object.defineProperty(v,'buffered',{configurable:true,get:()=>({length:1,start:()=>0,end:()=>${yes ? "v.duration" : "v.currentTime+3"}})})})()`);
  await loaded(false);
  let from = await tv.js(`${v}.currentTime`);
  await tv.key("right", 5, 260);
  await tv.wait(1200);
  let at = await tv.js(`${v}.currentTime`);
  let jumps = await tv.js("__jumps");
  await tv.shot("skip");
  check("five taps are one jump", jumps === 1, { jumps });
  check("and it goes as far as five", at - from > 45 && at - from < 60, { from, at });
  await loaded(true);
  await tv.key("left", 1, 200);
  jumps = await tv.js("__jumps");
  check("what is loaded comes at once", jumps === 1, { jumps });
  await loaded(false);
  await tv.hold("right", 1200);
  await tv.wait(200);
  jumps = await tv.js("__jumps");
  check("a long press jumps when it is let go", jumps === 1, { jumps });
};
