// How smooth and how fast the app is on a slow processor. RATE is how many times slower than this computer (6 is about
// a 2020 to 2022 set). For each kind of press: milliseconds until the first frame that answers it, frames that came late
// while things moved, the longest block, and the work of a press by kind. PICS is a folder with p0..p23.jpg (posters)
// and b0..b23.jpg (wide pictures), so decoding costs what it costs with real ones. OUT_TRACE keeps the traces.
import fs from "node:fs";
import { options as curtain } from "./curtain.mjs";

const RATE = Number(process.env.RATE || 6);
const PICS = process.env.PICS || "/tmp/pics";
// rows, titles, player or pages: parts that can run beside each other; without it all of them run.
const PART = process.env.PART || "";
const picture = (kind, n) => ({ type: "image/jpeg", body: fs.readFileSync(`${PICS}/${kind}${n % 24}.jpg`) });

export const options = {
  ...curtain,
  init: `${curtain.init};localStorage.setItem("curtainFirstRun",'"over"');
  window.__keys=[];window.__long=[];
  try{new PerformanceObserver(l=>l.getEntries().forEach(e=>__long.push([e.startTime,e.duration]))).observe({entryTypes:["longtask"]})}catch(e){}
  window.addEventListener("keydown",function(e){
    var rec={at:Math.min(e.timeStamp||performance.now(),performance.now()),frames:[],code:e.keyCode};__keys.push(rec);
    var tick=function(){var n=performance.now();rec.frames.push(n);if(n-rec.at<520)requestAnimationFrame(tick)};requestAnimationFrame(tick);
  },true);`,
  outside(url) {
    const one = url.match(/image\.tmdb\.org\/t\/p\/\w+\/([pb])(\d+)/);
    return one ? picture(one[1], Number(one[2])) : curtain.outside(url);
  }
};

const middle = (list, part = 0.5) => (list.length ? list.slice().sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * part))] : 0);
const round = (n) => Math.round(n * 10) / 10;
export const results = {};

export default async (tv) => {
  await tv.send("Performance.enable");
  const spent = async () => Object.fromEntries((await tv.send("Performance.getMetrics")).metrics.map(({ name, value }) => [name, value]));
  const measure = async (name, presses, run) => {
    await tv.js("__keys.length=0;__long.length=0");
    const before = await spent();
    if (process.env.PROFILE === name) {
      await tv.send("Profiler.enable");
      await tv.send("Profiler.setSamplingInterval", { interval: 500 });
      await tv.send("Profiler.start");
    }
    await run();
    if (process.env.PROFILE === name) fs.writeFileSync(process.env.PROFILE_TO || "/tmp/perf.cpuprofile", JSON.stringify((await tv.send("Profiler.stop")).profile));
    const after = await spent();
    const { keys, long } = await tv.js("({keys:__keys,long:__long})");
    const first = keys.map((k) => (k.frames[1] || k.frames[0]) - k.at);
    // The first frame can still be the old picture; what is late after it is what an eye sees.
    const late = keys.map((k) => k.frames.slice(1).reduce((sum, at, i) => sum + Math.max(0, Math.round((at - k.frames[i]) / 16.7) - 1), 0));
    const per = (what) => round(((after[what] - before[what]) * 1000) / presses);
    const row = { answer: round(middle(first)), worst: round(Math.max(0, ...first)), late: round(late.reduce((a, b) => a + b, 0) / (late.length || 1)), block: round(Math.max(0, ...long.map((l) => l[1]))), script: per("ScriptDuration"), style: per("RecalcStyleDuration"), layout: per("LayoutDuration"), task: per("TaskDuration"), nodes: after.Nodes };
    results[name] = row;
    console.log(name.padEnd(16), Object.entries(row).map(([k, v]) => `${k} ${v}`.padEnd(14)).join(""));
  };
  const at = (code) => tv.js(code);

  await tv.send("Emulation.setCPUThrottlingRate", { rate: RATE });
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 90000);
  const marks = await at("({first:Math.round(performance.now()),paint:(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime,evaluated:(performance.getEntriesByType('mark').find(m=>/evaluated/.test(m.name))||{}).startTime,blocked:Math.round(__long.reduce((a,l)=>a+l[1],0))})");
  console.log("start:", JSON.stringify(marks));
  results.start = marks;
  await tv.until("[...document.querySelectorAll('.cp-row-title')].some(n=>/New for you|Picked/.test(n.textContent))", 90000).catch((e) => console.log(e.message));
  await tv.wait(4000);
  const page = async (name, press, there, gone = 3000) => {
    // Looked at in every frame; that frame has been handed on once it is over.
    await tv.js(`window.__t0=0;window.__t1=0;window.addEventListener('keydown',(e)=>{window.__t0=Math.min(e.timeStamp,performance.now());
      const look=()=>{if(__t1)return;if(${there})setTimeout(()=>{__t1=performance.now()},0);else requestAnimationFrame(look)};requestAnimationFrame(look)},{capture:true,once:true})`);
    await measure(name, 1, async () => {
      await press();
      await tv.until("window.__t1", 40000);
      results[`${name} shown`] = await at("Math.round(__t1-__t0)");
      await tv.wait(gone);
    });
    console.log("  ".padEnd(16), "shown after", results[`${name} shown`]);
  };
  const seen = (selector) => `[...document.querySelectorAll(${JSON.stringify(selector)})].some(n=>n.offsetWidth)`;
  if (!PART || PART === "rows") {
    await measure("rest", 1, () => tv.wait(5000));
    await measure("spotlight", 6, async () => {
      for (const key of ["down", "up", "down", "up", "down", "up"]) await tv.key(key, 1, 900);
    });
    await tv.rows();
    await measure("right", 8, () => tv.key("right", 8, 900));
    await measure("right quick", 8, () => tv.key("right", 8, 230));
    await tv.wait(1500);
    await measure("right held", 25, () => tv.hold("right", 2900));
    await tv.wait(1500);
    await measure("left", 6, () => tv.key("left", 6, 900));
    await measure("down", 6, () => tv.key("down", 6, 1100));
    await measure("up", 6, () => tv.key("up", 6, 1100));
    await measure("down quick", 6, () => tv.key("down", 6, 260));
    await tv.wait(2000);
    await tv.key("up", 9, 300);
  }
  if (!PART || PART === "titles") {
    await tv.key("down", 2, 900);
    for (const time of ["", " again"]) {
      await page(`title${time}`, () => tv.key("ok", 1, 0), seen("#detail .series-detail-actions .focused"));
      await measure(`title down${time}`, 4, () => tv.key("down", 4, 900));
      await measure(`title up${time}`, 4, () => tv.key("up", 4, 900));
      await page(`title back${time}`, () => tv.key("back", 1, 0), seen("#home .cp-page"));
      await tv.key("right", 1, 2500);
    }
    await page("title show", () => tv.key("ok", 1, 0), seen("#detail .series-detail-actions .focused"));
    await tv.key("back", 1, 2500);
  }
  if (!PART || PART === "player") {
    // The half watched show, on from where it was.
    await tv.key("right", 1, 2500);
    await page("play", () => tv.key("ok", 1, 0), "(document.querySelector('video')||{}).currentTime>0", 1500);
    await measure("player keys", 6, async () => {
      await tv.key("ok", 1, 900);
      await tv.key("right", 2, 500);
      await tv.key("down", 1, 500);
      await tv.key("ok", 1, 900);
      await tv.key("back", 1, 900);
    });
    for (let i = 0; i < 6 && !(await at(seen("#home .cp-page"))); i += 1) await tv.key("back", 1, 1500);
  }
  if (!PART || PART === "pages") {
    // Along the words at the top.
    await tv.key("back", 1, 900);
    await measure("menu", 2, () => tv.key("right", 2, 500));
    await page("movies", () => tv.key("ok", 1, 0), seen("#movies .cp-card.drawn"));
    await tv.key("back", 1, 700);
    await tv.key("left", 1, 400);
    await page("shows", () => tv.key("ok", 1, 0), seen("#shows .cp-card.drawn"));
    await tv.key("back", 1, 700);
    await tv.key("left", 2, 400);
    await page("search", () => tv.key("ok", 1, 0), seen(".sr-page .sr-focus"));
    await measure("search keys", 6, async () => {
      await tv.key("right", 3, 300);
      await tv.key("down", 3, 300);
    });
    await tv.key("up", 4, 200);
    await tv.key("right", 6, 300);
    await tv.wait(1500);
    await measure("search posters", 6, async () => {
      await tv.key("right", 2, 700);
      await tv.key("down", 4, 700);
    });
    await tv.key("back", 2, 900);
    await tv.key("back", 1, 1500);
    for (let i = 0; i < 6 && !(await at(seen("#home .cp-menu-item.focused"))); i += 1) await tv.key("back", 1, 900);
    await tv.key("right", 8, 250);
    await page("settings", () => tv.key("ok", 1, 0), seen("#settings [data-section]"));
    await measure("settings down", 6, () => tv.key("down", 6, 700));
    await tv.key("right", 1, 700);
    await measure("settings rows", 5, () => tv.key("down", 5, 500));
  }
  if (process.env.SAVE) fs.writeFileSync(process.env.SAVE, JSON.stringify(results, null, 1));
};
