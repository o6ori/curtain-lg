// The phone as a remote: its page is opened in a tab, its buttons are pressed, words are searched, a title is opened and played.
// With the helpers of the packaged app, as in setup.mjs.
import { openSettings, options as settings } from "./settings.mjs";
import { options as setup, startHelpers } from "./setup.mjs";

export const options = { ...setup, init: `${setup.init};${settings.init}` };
const screen = "([...document.querySelectorAll('.screen')].find((node)=>node.offsetWidth)||{}).id";
const letter = "(document.querySelector('.sr-focus')||{textContent:''}).textContent.trim()";

export default async (tv) => {
  const helpers = await startHelpers();
  const check = (name, right, seen = "") => {
    console.log(right ? "ok " : "BAD", name, right ? "" : JSON.stringify(seen));
    if (!right) process.exitCode = 1;
  };
  try {
    await tv.open();
    await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000);
    await tv.wait(500);
    await openSettings(tv, "integration");
    const row = "document.querySelector('[data-focus-key=\"integration:hub:remote\"]')";
    await tv.until(`!!${row}`, 5000);
    await tv.shot("r0-row");
    await tv.js(`${row}.click()`);
    await tv.until("document.querySelector('.su-code')", 15000);
    await tv.wait(500);
    await tv.shot("r1-code");
    // Only a home network's addresses may use it, and this machine's may be none.
    const page = (await tv.js("document.querySelector('.su-address').textContent")).replace(/\/\/[\d.]+:/, "//127.0.0.1:");
    check("a place of its own", /:8142\//.test(page), page);
    const send = async (command) => {
      const answer = await fetch(new URL("api/do", page), { method: "POST", body: JSON.stringify(command) });
      return answer.ok ? (await answer.json()).done : answer.status;
    };
    const press = async (key, wait = 400) => {
      const began = Date.now();
      const done = await send({ do: "key", key });
      const took = Date.now() - began;
      await tv.wait(wait);
      return done === true ? took : -1;
    };
    const before = await tv.js("document.querySelectorAll('.su-row').length");
    check("the phone's page comes", (await (await fetch(page)).text()).includes('data-key="UP"'));
    check("hello", (await send({ do: "hello" })) === true);
    await tv.wait(500);
    check("the TV says a phone is connected", (await tv.js("document.querySelectorAll('.su-row').length")) === before + 1);
    await tv.shot("r2-connected");
    check("something else is not taken", (await send({ do: "key", key: "HOME" })) === 400);
    check("nothing plays", (await send({ do: "playPause" })) === false);

    const times = [await press("DOWN"), await press("UP")];
    check("the presses come soon", times.every((ms) => ms >= 0 && ms < 700), times);
    await press("OK", 1200);
    check("OK on Done goes back to settings", (await tv.js(screen)) === "settings", await tv.js(screen));
    check("Down moves in settings", await (async () => {
      const on = "document.activeElement&&document.activeElement.dataset.focusKey||''";
      const was = await tv.js(on);
      await press("DOWN");
      const now = await tv.js(on);
      if (now === was) await press("UP");
      return (await tv.js(on)) !== was || now !== was;
    })(), await tv.js("document.activeElement.outerHTML.slice(0,200)"));

    check("words open the search", (await send({ do: "text", value: "north" })) === true);
    await tv.until(`${screen}==='search'`, 5000);
    let titles = [];
    for (let i = 0; i < 12 && !titles.length; i += 1) {
      await tv.wait(500);
      ({ titles } = await (await fetch(new URL("api/titles", page))).json());
    }
    check("the phone gets the titles", titles.length > 0 && /^north/i.test(titles[0].name), titles.slice(0, 3));
    await tv.shot("r3-search");
    const from = await tv.js(letter);
    await press("RIGHT");
    check("Right moves on the letters", (await tv.js(letter)) !== from, [from, await tv.js(letter)]);
    check("other words while search is open", (await send({ do: "text", value: "tide" })) === true);
    check("no old titles for new words", !(await (await fetch(new URL("api/titles", page))).json()).titles.some(({ name }) => /north/i.test(name)));
    await send({ do: "text", value: "north" });
    await tv.wait(2500);
    check("a title that isn't shown is refused", (await send({ do: "open", type: "movie", id: "tt0" })) === false);
    check("a title opens", (await send({ do: "open", type: titles[0].type, id: titles[0].id })) === true);
    await tv.until(`${screen}==='detail'`, 10000);
    await tv.wait(2500);
    await tv.shot("r4-title");
    await press("BACK", 1200);
    check("Back leaves the title", (await tv.js(screen)) === "search", await tv.js(screen));

    // The same with a film on: Home, the half watched show, and the buttons below the arrows.
    for (let i = 0; i < 4 && (await tv.js(screen)) !== "home"; i += 1) await press("BACK", 1200);
    await tv.wait(1500);
    if (await tv.js("!!document.querySelector('.cp-menu-item.focused')")) await press("DOWN", 700);
    await press("RIGHT", 700);
    await press("OK");
    await tv.until("document.querySelector('video') && document.querySelector('video').currentTime > 0.5", 25000);
    await tv.wait(2500);
    const film = () => tv.js("(()=>{const v=document.querySelector('video');return {at:v.currentTime,paused:v.paused}})()");
    check("pause", (await send({ do: "playPause" })) === true && (await tv.wait(500), (await film()).paused));
    const stood = (await film()).at;
    check("on by 30 seconds", (await send({ do: "seek", seconds: 30 })) === true && (await tv.wait(1200), Math.abs((await film()).at - stood - 30) < 3), [stood, (await film()).at]);
    await send({ do: "seek", seconds: -10 });
    await tv.wait(1200);
    check("back by 10 seconds", Math.abs((await film()).at - stood - 20) < 3, [stood, (await film()).at]);
    await tv.shot("r5-player");
    check("play", (await send({ do: "playPause" })) === true && (await tv.wait(700), !(await film()).paused), await film());
    check("no search while a film plays", (await send({ do: "text", value: "tide" })) === false && (await tv.js(screen)) === "player");
    for (let i = 0; i < 3 && (await tv.js(screen)) === "player"; i += 1) await press("BACK", 1500);
    check("Back leaves the film", (await tv.js(screen)) !== "player", await tv.js(screen));

    // Behind another app nothing listens; in front again the same address works.
    const show = (hidden) => tv.js(`Object.defineProperty(document,'hidden',{configurable:true,get:()=>${hidden}});document.dispatchEvent(new Event('visibilitychange'));1`);
    await show(true);
    await tv.wait(1200);
    check("quiet behind another app", (await fetch(page).then(({ status }) => status, () => 0)) !== 200);
    await show(false);
    let back = 0;
    for (let i = 0; i < 10 && back !== true; i += 1) {
      await tv.wait(700);
      back = await send({ do: "hello" }).catch(() => 0);
    }
    check("the same address again", back === true, back);
  } finally {
    helpers.kill();
  }
};
