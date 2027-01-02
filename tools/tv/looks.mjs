// Pictures of the pages to lay beside the Fire TV app's: a show with its episodes and cast, its sources, profiles.
import { options as walk } from "./walk.mjs";
export const options = { init: `${walk.init};localStorage.setItem("curtainFirstRun",'"over"');` };
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(1500);
  await tv.shot("0-home");
  await tv.key("up");
  await tv.key("right");
  await tv.key("ok");
  await tv.wait(2500);
  await tv.rows();
  await tv.key("ok");
  await tv.wait(3500);
  await tv.shot("1-show");
  await tv.key("right", 1, 500);
  await tv.shot("2-button");
  for (let i = 0; i < 6; i += 1) {
    await tv.key("down", 1, 900);
    await tv.shot(`3-down${i}`);
  }
  await tv.key("up", 8, 300);
  await tv.key("left", 3, 200);
  await tv.key("right", 1, 300);
  await tv.key("ok");
  await tv.wait(4000);
  await tv.shot("5-sources");
  await tv.key("down", 1, 700);
  await tv.shot("5-sources-down");
  await tv.key("up", 3, 400);
  await tv.key("right", 1, 400);
  await tv.key("left", 1, 400);
  await tv.key("left", 1, 400);
  await tv.key("ok", 1, 900);
  await tv.shot("5-sources-order");
  await tv.key("down", 2, 200);
  await tv.key("ok", 1, 900);
  await tv.shot("5-sources-ordered");
  await tv.key("back", 1, 2500);
  await tv.key("left", 3, 200);
  await tv.key("ok");
  await tv.wait(5000);
  console.log(await tv.js("location.hash"));
  await tv.shot("4-play");
  if (await tv.js("/player/.test(location.hash)")) {
    await tv.key("back", 1, 2500);
    await tv.shot("6-back");
  }
  await tv.js("location.hash='';location.reload()").catch(() => null);
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(1500);
  await tv.key("up");
  await tv.key("left", 5, 200);
  await tv.key("ok");
  await tv.wait(2500);
  await tv.shot("7-profiles");
};
