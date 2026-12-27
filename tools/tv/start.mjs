// How long Play takes to show a picture, with one add-on that answers soon with a great source and one that takes 6 s.
// START=late presses Play three seconds after the title opened, START=at-once as soon as its page stands.
const add = (ms, what) => `window.__TV_TEST_BASE__+"/fx/after${ms}/${encodeURIComponent(what)}"`;
export const options = {
  init: `try{if(!localStorage.getItem("installedAddonUrls"))localStorage.setItem("installedAddonUrls",JSON.stringify([window.__TV_TEST_BASE__+"/fx",${add(700, "2160p WEB-DL HDR10 DDP5.1 H.265")},${add(6000, "1080p WEB-DL DDP5.1 H.264")}]))}catch(e){};localStorage.setItem("curtainFirstRun",'"over"');
    window.__played=0;window.__asked=[];document.addEventListener("playing",()=>{window.__played=window.__played||performance.now()},true);
    const f=window.fetch.bind(window);window.fetch=(u,o)=>{const at=String(u.url||u);if(at.includes("/stream/"))window.__asked.push([Math.round(performance.now()),at.split("/fx/")[1].split("/")[0]]);return f(u,o)};
    window.addEventListener("keydown",(e)=>{if(e.keyCode===13)window.__ok=performance.now()},true);`
};
async function play(tv, name) {
  await tv.js("window.__played=0;window.__asked=[];window.__shown=performance.now()");
  await tv.key("ok");
  await tv.until("location.hash.includes('detail')||document.querySelector('#detail .series-detail-actions .focused')", 9000);
  await tv.until("document.querySelector('#detail .series-detail-actions .focused')", 9000);
  if (name === "late") await tv.wait(3000);
  await tv.key("ok");
  const pressed = await tv.js("window.__ok");
  await tv.until("window.__played", 20000);
  const [played, asked, src] = await tv.js("[window.__played,JSON.stringify(window.__asked.map(([t,n])=>[Math.round(t-window.__ok),n])),(document.querySelector('video')||{}).currentSrc]");
  console.log(`${name === "late" ? "Play after 3 s on the page" : "Play at once"}: picture after ${Math.round(played - pressed)} ms; plays ${src.split("?")[1]}; asked (ms from Play) ${asked}`);
  await tv.shot(name);
}
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.until("typeof window.CurtainShared === 'object' && !window.CurtainData", 20000);
  await tv.wait(1500);
  await tv.key("down", 1);
  await tv.wait(700);
  await play(tv, process.env.START || "late");
};
