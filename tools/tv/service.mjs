// The page of a streaming service: rows of posters like Home's, further titles, a title and back to the card.
import { options as made } from "./curtain.mjs";
export const options = made;
const top = "[...document.querySelectorAll('.cp-row')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).filter(n=>n.getBoundingClientRect().top>90).map(n=>n.firstChild.textContent)[0]";
const title = "(document.querySelector('.cp-title.on .cp-name')||{}).textContent";
export default async (tv) => {
  const check = (name, right, seen = "") => {
    console.log(right ? "ok " : "BAD", name, right ? "" : JSON.stringify(seen));
    if (!right) process.exitCode = 1;
  };
  await tv.open();
  await tv.until("[...document.querySelectorAll('.cp-row-title')].some(n=>/New for you|Picked/.test(n.textContent))", 30000).catch(() => {});
  await tv.wait(2000);
  for (let i = 0; i < 20 && !/service/i.test(await tv.js(top)); i += 1) {
    await tv.key("down", 1, 700);
  }
  await tv.key("right");
  await tv.wait(400);
  const card = await tv.js(title);
  await tv.shot("v0-card");
  await tv.key("ok");
  await tv.wait(2500);
  await tv.shot("v1-service");
  check("the service's name is at the top", (await tv.js("document.querySelector('.cp-service-name').textContent")) === card, card);
  check("it starts in its first row", (await tv.js(top)) === "Popular Shows", await tv.js(top));
  check("there is no grid and no tab", !(await tv.js("!!document.querySelector('.folder-detail-tab, .seeall-card')")));
  const seen = [await tv.js(top)];
  for (let i = 0; i < 6; i += 1) {
    await tv.key("down", 1, 900);
    const now = await tv.js(top);
    if (now !== seen[seen.length - 1]) seen.push(now);
  }
  check("six rows", seen.join() === "Popular Shows,Popular Movies,New Shows,New Movies,Top Rated Shows,Top Rated Movies", seen);
  await tv.key("up", 4, 500);
  await tv.key("right", 26, 330);
  await tv.wait(900);
  await tv.shot("v2-further");
  const further = await tv.js(title);
  check("further titles load on the way", /\d/.test(further), further);
  await tv.key("ok");
  await tv.wait(2500);
  check("OK opens the title", await tv.js("!!document.querySelector('#detail:not(.parked)')&&document.querySelector('#detail').offsetWidth>0"));
  await tv.key("back");
  await tv.wait(1500);
  check("Back returns to it", (await tv.js(title)) === further, await tv.js(title));
  await tv.key("back");
  await tv.wait(1200);
  check("and then to the card on Home", !(await tv.js("!!document.querySelector('.cp-service-name')")) && (await tv.js(title)) === card, await tv.js(title));
};
