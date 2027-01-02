// How long Play takes to show a picture, with one add-on that answers soon with a great source and one that takes 6 s.
// START=late presses Play three seconds after the title opened, START=at-once as soon as its page stands,
// START=card goes on with the half watched show after three seconds on its card.
const add = (ms, what) => `window.__TV_TEST_BASE__+"/fx/after${ms}/${encodeURIComponent(what)}"`;
const half = (id, contentType, more = {}) => ({ profileId: "1", contentId: id, contentType, videoId: id, title: "Half watched", positionMs: 1800000, durationMs: 5400000, updatedAt: 1766700000000, ...more });
const HALF = [half("tt9100000", "movie"), half("tt9200001", "series", { videoId: "tt9200001:1:2", season: 1, episode: 2, updatedAt: 1766600000000 })];
export const options = {
  init: `${process.env.START === "card" ? `localStorage.setItem("watchProgressItems",${JSON.stringify(JSON.stringify(HALF))});` : ""}try{if(!localStorage.getItem("installedAddonUrls"))localStorage.setItem("installedAddonUrls",JSON.stringify([window.__TV_TEST_BASE__+"/fx",${add(700, "2160p WEB-DL HDR10 DDP5.1 H.265")},${add(6000, "1080p WEB-DL DDP5.1 H.264")}]))}catch(e){};localStorage.setItem("curtainFirstRun",'"over"');
    window.__played=0;window.__asked=[];document.addEventListener("playing",()=>{window.__played=window.__played||performance.now()},true);
    const f=window.fetch.bind(window);window.fetch=(u,o)=>{const at=String(u.url||u);if(at.includes("/stream/"))window.__asked.push([Math.round(performance.now()),at.split("/fx/")[1].split("/")[0]]);return f(u,o)};
    window.addEventListener("keydown",(e)=>{if(e.keyCode===13)window.__ok=performance.now()},true);`
};
const told = async (tv, name, pressed) => {
  await tv.until("window.__played", 20000);
  const [played, asked, src] = await tv.js("[window.__played,JSON.stringify(window.__asked.map(([t,n])=>[Math.round(t-window.__ok),n])),(document.querySelector('video')||{}).currentSrc]");
  console.log(`${name}: picture after ${Math.round(played - pressed)} ms; plays ${src.split("?")[1]}; asked (ms from Play) ${asked}`);
};
async function play(tv, name) {
  await tv.js("window.__played=0;window.__asked=[];window.__shown=performance.now()");
  await tv.key("ok");
  await tv.until("location.hash.includes('detail')||document.querySelector('#detail .series-detail-actions .focused')", 9000);
  await tv.until("document.querySelector('#detail .series-detail-actions .focused')", 9000);
  if (name === "late") await tv.wait(3000);
  await tv.key("ok");
  const pressed = await tv.js("window.__ok");
  await told(tv, name === "late" ? "Play after 3 s on the page" : "Play at once", pressed);
  await tv.shot(name);
}
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(1500);
  await tv.rows();
  if (process.env.START === "card") {
    await tv.key("right");
    await tv.js("window.__asked=[]");
    await tv.wait(3000);
    await tv.key("ok");
    await told(tv, "Going on with a card", await tv.js("window.__ok"));
    return tv.shot("card");
  }
  await tv.key("down", 1);
  await tv.wait(700);
  await play(tv, process.env.START || "late");
};
