// The shared Android code inside the app: does it start, how long does it take, does it order and pick sources, does it stay.
import { options as walk } from "./walk.mjs";
export const options = walk;
const state = (tv) =>
  tv.js(`(async()=>{
    const saved=await new Promise(r=>{const o=indexedDB.open("curtainShared");o.onsuccess=()=>{const g=o.result.transaction("texts").objectStore("texts").getAllKeys();g.onsuccess=()=>r(g.result.length)};o.onerror=()=>r("none")});
    const parts=performance.getEntriesByType("resource").filter(e=>/assets\\/curtain/.test(e.name)).map(e=>e.name.split("/").pop());
    return JSON.stringify({started:typeof window.CurtainShared,left:typeof window.CurtainData,parts,saved})})()`);
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.until("typeof window.CurtainShared === 'object' && !window.CurtainData", 20000);
  await tv.wait(2500);
  console.log("shared code:", await state(tv));
  await tv.key("down", 1);
  await tv.wait(700);
  await tv.key("ok");
  await tv.wait(3000);
  await tv.shot("s1-title");
  await tv.key("ok");
  await tv.wait(7000);
  await tv.shot("s2-playing");
  console.log("playing:", await tv.js("location.hash+' '+decodeURIComponent((document.querySelector('video')||{}).currentSrc||'nothing')"));
  await tv.key("back", 1);
  await tv.wait(2500);
  await tv.shot("s3-sources");
  console.log("after back:", await tv.js("location.hash+' | '+document.body.innerText.replace(/\\n+/g,' / ').slice(0,700)"));
};
