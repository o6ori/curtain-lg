// The player: playing, and paused with everything the pause screen offers.
import { options as curtain } from "./curtain.mjs";
export const options = curtain;
const where = `(()=>{const v=document.querySelector('video');const deck=document.querySelector('.player-pause-deck:not(.hidden)');const n=document.querySelector(deck?'.player-pause-deck .focused, #playerSkipIntro .focused':'#player .focused');
  return (v?v.currentTime.toFixed(1)+(v.paused?' paused':' playing'):'no film')+' | '+(deck?'pause screen':'no pause screen')+' | '+(document.querySelector('#playerUiRoot.controls-visible')?'controls':'bare')+' | '+(n?(n.dataset.pauseKey||n.className.slice(0,60))+' '+n.textContent.trim().slice(0,30):'none')})()`;
export default async (tv) => {
  const steps = [];
  const press = async (keys, expect) => {
    for (const key of keys.split(" ")) await tv.key(key, 1, 250);
    const now = await tv.js(where);
    const right = expect.test(now);
    steps.push(right);
    console.log(right ? "ok " : "BAD", keys, "|", now, right ? "" : `| wanted ${expect}`);
  };
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(1500);
  await tv.rows();
  await tv.key("right"); // the half watched show
  await tv.wait(500);
  await tv.key("ok");
  await tv.until("document.querySelector('video') && document.querySelector('video').currentTime > 0.5", 25000);
  await tv.wait(2500);
  await tv.shot("p1-playing");
  await press("ok", /paused \| pause screen \| \w+ \| play/);
  await tv.until("[...document.querySelectorAll('.pd-thumbs .pd-pill')].some(n=>n.offsetWidth)", 8000);
  await tv.shot("p2-paused");
  await press("right", /bar/);
  await press("right right", /paused.*bar/);
  await tv.wait(500); // taps are added up before the film jumps
  await press("up right right ok", /^2\d.*thumb:LOVE/);
  await tv.wait(400);
  await tv.shot("p3-thumb");
  await press("up", /restart Start over/);
  await tv.shot("p4-out");
  await press("left", /back Back/);
  await press("down down down", /choice:/);
  await tv.shot("p5-choices");
  for (let i = 0; i < 3; i += 1) await press("right", /choice:/);
  await press("ok", /no pause screen/);
  await tv.wait(600);
  await tv.shot("p6-panel");
  await press("back", /paused \| pause screen \| \w+ \| choice:/);
  await press("left left", /choice:/);
  await press("back", /paused \| no pause screen/);
  await press("up", /paused \| pause screen/);
  await press("up", /play/);
  await press("ok", /playing \| no pause screen/);
  await tv.wait(500);
  await tv.shot("p7-on");
  await press("ok up up ok", /^\d\.\d playing/);
  await press("ok right", /pause screen \| \w+ \| bar/);
  await tv.hold("right", 1500);
  await press("ok", /playing \| no pause screen/);
  await press("up", /playing \| no pause screen \| controls/);
  await tv.wait(500);
  await tv.shot("p8-controls");
  if (steps.includes(false)) throw new Error("the pause screen went wrong");
};
