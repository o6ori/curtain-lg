// The spotlights at the start: they open onto Home, onto the Home of last time and onto the profiles, a press ends them
// without reaching the page, and they stay away when switched off. Pictures of each moment go to the folder.
import { options as curtain } from "./curtain.mjs";

export const options = {
  ...curtain,
  opening: true,
  init: `${curtain.init};localStorage.setItem("curtainFirstRun",'"over"');
  window.__heard=[];window.addEventListener("keydown",(e)=>__heard.push(e.keyCode));
  new MutationObserver(()=>{const on=Boolean(document.getElementById("curtain-opening"));if(on&&!window.__began)window.__began=Date.now();if(!on&&window.__began&&!window.__ended)window.__ended=Date.now()}).observe(document,{childList:true,subtree:true});`
};

export default async (tv) => {
  let failed = 0;
  const say = (ok, what, more = "") => {
    failed += ok ? 0 : 1;
    console.log(ok ? "ok " : "BAD", what, more);
  };
  const there = "Boolean(document.getElementById('curtain-opening'))";
  const age = () => tv.js("window.__began?Date.now()-window.__began:-1");
  const lasted = () => tv.js("window.__ended-window.__began");
  const start = async () => {
    await tv.open();
    await tv.until(there, 20000);
  };
  const filmed = async (name, times) => {
    for (const at of times) {
      const wait = at - (await age());
      if (wait > 0) await tv.wait(wait);
      await tv.shot(`${name}-${String(at).padStart(4, "0")}`);
    }
  };

  await start();
  say(true, "the lights come at the first start");
  await filmed("first", [500, 1000, 1700]);
  await tv.until(`!${there}`, 30000);
  say(await tv.js("document.querySelectorAll('#home .cp-card.drawn').length>2"), "they open onto Home", `after ${await lasted()} ms`);
  await tv.shot("first-home");
  await tv.until("localStorage.getItem('nuvio.homePicture')", 40000);

  await start();
  say(await tv.js("NuvioBootGuard.isHomePicture()"), "the Home of last time stands behind them");
  await filmed("second", [2050, 2250, 2450]);
  await tv.until(`!${there}`, 30000);
  say((await lasted()) < 4600, "they open onto it", `after ${await lasted()} ms`);

  await tv.wait(3000);
  await start();
  await tv.wait(300);
  await tv.key("right", 1, 30);
  await tv.until(`!${there}`, 3000);
  say((await lasted()) < 1800, "a press ends them", `after ${await lasted()} ms`);
  say(!(await tv.js("__heard.includes(39)")), "and does not reach the page");
  await tv.until("!NuvioBootGuard.isHomePicture()", 30000);
  await tv.key("right", 1, 600);
  say(await tv.js("__heard.includes(39)"), "the next press does");

  await tv.js(`localStorage.setItem("profiles",JSON.stringify([{id:"1",name:"Wil",isPrimary:true,avatarColorHex:"#1E88E5"}]));localStorage.setItem("openWithLastProfile","false")`);
  await start();
  say(!(await tv.js("NuvioBootGuard.isHomePicture()")), "no Home behind them when the profiles come first");
  await tv.until("document.querySelector('.profile-card')&&document.querySelector('.profile-card').offsetWidth", 30000);
  await filmed("profiles", [2350]);
  await tv.until(`!${there}`, 30000);
  say(await tv.js("Boolean(document.querySelector('.profile-card').offsetWidth)"), "they open onto the profiles, also with a single one", `after ${await lasted()} ms`);
  await tv.shot("profiles-after");

  await tv.js("localStorage.setItem('startupSplashEnabled','false')");
  await tv.open();
  await tv.wait(200);
  await tv.until("document.querySelector('.profile-card')", 30000);
  say(!(await tv.js("window.__began")), "not when switched off");
  if (failed) throw new Error(`${failed} went wrong`);
};
