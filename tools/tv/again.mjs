// The second start: Home as it was last time stands there before the app has been read, what is pressed on it is not
// lost, and it stays away where the app asks for a profile first.
import { options as curtain } from "./curtain.mjs";

export const options = { ...curtain, init: `${curtain.init};localStorage.setItem("curtainFirstRun",'"over"')` };

export default async (tv) => {
  let failed = 0;
  const say = (ok, what, more = "") => {
    failed += ok ? 0 : 1;
    console.log(ok ? "ok " : "BAD", what, more);
  };
  const standing = "Boolean(window.NuvioBootGuard&&NuvioBootGuard.isHomePicture())";
  const live = `!(${standing})&&document.querySelectorAll('#home .cp-card.drawn').length>2`;
  const title = "[...document.querySelectorAll('#home .cp-spot-name, #home .cp-spot-pill.on')].map(n=>n.textContent).join(' ')";
  const again = async () => {
    await tv.open();
    await tv.until("window.NuvioBootGuard&&document.body", 20000);
    return tv.js(standing);
  };

  await tv.open();
  await tv.until(live, 60000);
  say(!(await tv.js("localStorage.getItem('nuvio.homePicture')")), "nothing is kept before Home stood still");
  await tv.until("localStorage.getItem('nuvio.homePicture')", 40000);
  const first = await tv.js(title);

  await tv.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  const kept = await tv.js("JSON.parse(localStorage.getItem('nuvio.homePicture')).spot.title");
  say(await again(), "the picture stands at the second start");
  await tv.shot("picture");
  say(await tv.js("getComputedStyle(document.querySelector('#nuvio-startup-splash .cp-frame')).visibility==='visible'"), "it shows Home");
  await tv.key("right", 1, 40);
  say(await tv.js(standing), "a press while it stands");
  await tv.until(live, 60000);
  await tv.wait(1500);
  await tv.shot("live");
  const second = await tv.js(title);
  say(second === `${kept} More Info` && !first.startsWith(kept), "moved the spotlight once it was there, which is another one than last time", `${first} > ${second}`);
  say(await tv.js("!document.getElementById('nuvio-startup-splash')"), "the picture is gone");
  await tv.send("Emulation.setCPUThrottlingRate", { rate: 1 });

  await tv.wait(6000);
  await tv.js(`localStorage.setItem("webos_last_resume_route", JSON.stringify({route:"search",params:{},savedAt:Date.now()}))`);
  say(!(await again()), "not when the TV goes back to another page");
  await tv.until("document.querySelector('.cp-page')", 30000);
  await tv.js("localStorage.removeItem('webos_last_resume_route');localStorage.setItem('activeProfileId','\"2\"')");
  say(!(await again()), "not for another profile");
  if (failed) throw new Error(`${failed} went wrong`);
};
