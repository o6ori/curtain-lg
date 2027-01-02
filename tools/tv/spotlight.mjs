// The spotlight of Home, Shows and Movies: its look, its keys, its trailer, Play and More Info; then the poster card settings.
import { options as rows } from "./rows.mjs";

export const options = rows;

const spot = (page) => `(()=>{const s=document.querySelector('#${page} .cp-spot');if(!s)return 'no box';const r=s.getBoundingClientRect();
  const on=document.querySelector('#${page}.screen .cp-stage.spot');const menu=document.querySelector('#${page} .cp-menu-item.focused');const pill=s.querySelector('.on');
  return [Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)].join(',')+' '+s.querySelector('.cp-spot-name').textContent+' ['+s.querySelector('.cp-spot-facts').textContent+'] '+(menu?'menu '+menu.dataset.route:on?'spot '+pill.dataset.pill:'rows '+(document.querySelector('#${page} .cp-title.on .cp-name')||{}).textContent)})()`;

export default async (tv) => {
  const say = async (what, page = "home") => console.log(what, "->", await tv.js("location.hash"), await tv.js(spot(page)));
  await tv.open();
  await tv.until("document.querySelector('#home .cp-spot-wide')", 20000).catch((e) => console.log(e.message));
  await tv.wait(1500);
  await tv.shot("s1-home");
  await say("start");
  await tv.key("left");
  await say("left");
  await tv.key("right", 2);
  await say("right twice");
  await tv.key("down");
  await tv.wait(120);
  await tv.shot("s2-halfway");
  await tv.wait(600);
  await tv.shot("s3-rows");
  await say("down");
  await tv.key("up");
  await tv.wait(600);
  await say("up");
  await tv.key("up");
  await say("up again");
  await tv.shot("s4-menu");
  await tv.key("down");
  await tv.until("document.querySelector('#home .cp-spot.playing')", 25000).catch((e) => console.log(e.message));
  await tv.wait(700);
  await tv.shot("s5-trailer");
  await tv.key("down");
  await tv.wait(900);
  console.log("trailer left in the box:", await tv.js("document.querySelectorAll('.cp-spot iframe').length"));
  await tv.key("up");
  await tv.wait(500);
  await tv.key("ok");
  await tv.wait(2500);
  await tv.shot("s6-info");
  await say("more info");
  await tv.key("back");
  await tv.wait(900);
  await say("back");
  await tv.key("left");
  await tv.key("ok");
  await tv.wait(3500);
  await tv.shot("s7-play");
  await say("play");
  for (let i = 0; i < 6 && !(await tv.js("!!document.querySelector('#home:not(.parked) .cp-spot')&&document.querySelector('#home').offsetParent!==null&&!document.querySelector('#detail:not(.parked) *, #player *')")); i += 1) await tv.key("back", 1, 900);
  await say("back");
  for (const page of ["shows", "movies"]) {
    await tv.key("up");
    await tv.key("right");
    await tv.key("ok");
    await tv.wait(2200);
    await tv.shot(`s8-${page}`);
    await say(page, page);
  }
};
