// What a hand does on the rows: hold a key, reach a row's end, rest until the trailer starts, hold OK, open a tile.
import { options as curtain } from "./curtain.mjs";

// Stands in for YouTube's own script: a player that shows a moving clock.
const youtube = `window.YT={Player:function(id,o){const t=this;let at=0,on=false,quiet=true;const n=document.getElementById(id);
n.style.cssText='width:100%;height:100%;background:#0a5;color:#fff;font:80px sans-serif';
setInterval(()=>{if(on){at+=.25;n.textContent='trailer '+at+(quiet?' quiet':' loud')}},250);
Object.assign(t,{getPlayerState:()=>on?1:2,getCurrentTime:()=>at,getDuration:()=>90,isMuted:()=>quiet,mute(){quiet=true},unMute(){quiet=false},playVideo(){on=true;setTimeout(()=>o.events.onStateChange({data:1,target:t}),50)},pauseVideo(){on=false},seekTo(){},destroy(){}});
setTimeout(()=>o.events.onReady({target:t}),200)}};window.onYouTubeIframeAPIReady()`;
export const options = {
  ...curtain,
  outside: (url) => (url.includes("www.youtube.com") ? { type: "text/javascript", body: youtube } : curtain.outside(url))
};

const title = "(document.querySelector('.cp-title.on .cp-name')||{}).textContent";
export default async (tv) => {
  await tv.open();
  await tv.until("[...document.querySelectorAll('.cp-row-title')].some(n=>/New for you|Picked/.test(n.textContent))", 30000).catch((e) => console.log(e.message));
  await tv.wait(2000);
  const say = async (what) => console.log(what, "->", await tv.js(title), await tv.js("location.hash"));

  await tv.rows();
  await tv.until("document.querySelector('.cp-frame.playing')", 25000).catch((e) => console.log(e.message));
  await tv.wait(700);
  await tv.shot("r1-trailer");
  await say("trailer: " + (await tv.js("!!document.querySelector('.cp-frame.playing iframe')")));
  await tv.key("down");
  await tv.wait(900);
  console.log("after a press:", await tv.js("[document.querySelectorAll('.cp-frame iframe').length, !!document.querySelector('.cp-frame.playing')].join()"));

  await say("start of the row");
  await tv.hold("right", 3500);
  await tv.wait(600);
  await say("held right");
  await tv.shot("r2-held");
  for (let i = 0; i < 40; i += 1) {
    await tv.key("right", 1, 120);
    if (i % 8 === 7) await say(`${i + 1} more presses`);
  }
  await tv.wait(700);

  await tv.hold("ok", 1100);
  await tv.wait(700);
  await tv.shot("r3-options");
  await say("options: " + (await tv.js("(document.querySelector('[role=dialog],[class*=dialog]')||{}).textContent")));
  await tv.key("back");
  await tv.wait(500);
  await say("closed");

  // The services row holds tiles.
  for (let i = 0; i < 14; i += 1) {
    const at = await tv.js("[...document.querySelectorAll('.cp-row')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).filter(n=>n.getBoundingClientRect().top>100).map(n=>n.firstChild.textContent)[0]");
    if (/service/i.test(at)) break;
    await tv.key("down", 1, 700);
  }
  await say("services");
  await tv.shot("r4-services");
  await tv.key("ok");
  await tv.wait(3000);
  await tv.shot("r5-tile");
  await say("tile");
  await tv.key("back");
  await tv.wait(1500);
  await say("back");

  // How much a press costs a processor four times slower, in milliseconds of work on the page's own thread.
  await tv.wait(3000);
  await tv.send("Performance.enable");
  await tv.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const spent = async () => Object.fromEntries((await tv.send("Performance.getMetrics")).metrics.map(({ name, value }) => [name, value * 1000]));
  for (const key of ["right", "down", "up"]) {
    const before = await spent();
    await tv.js("window.__long=[];window.__see=window.__see||new PerformanceObserver(l=>l.getEntries().forEach(e=>__long.push(Math.round(e.duration))));__see.observe({entryTypes:['longtask']})");
    await tv.key(key, 6, 900);
    const after = await spent();
    const of = (name) => ((after[name] - before[name]) / 6).toFixed(1);
    console.log(`${key}: script ${of("ScriptDuration")}, style ${of("RecalcStyleDuration")}, layout ${of("LayoutDuration")} ms a press; tasks over 50 ms:`, (await tv.js("__long")).join(" ") || "none");
  }
};
