// Home, a title, its sources, the player and back again, with invented titles and a test film.
export const options = {
  init: `try{if(!localStorage.getItem("installedAddonUrls"))localStorage.setItem("installedAddonUrls",JSON.stringify([window.__TV_TEST_BASE__+"/fx"]))}catch(e){}`
};
const text = (tv) =>
  tv.js("location.hash+' | '+document.body.innerText.replace(/\\n+/g,' / ').slice(0,260)");
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(2500);
  await tv.shot("1-home");
  console.log("home:", await text(tv));
  await tv.rows();
  await tv.key("right", 2);
  await tv.key("down", 1);
  await tv.wait(700);
  await tv.shot("2-moved");
  await tv.key("ok");
  await tv.wait(3000);
  await tv.shot("3-title");
  console.log("title:", await text(tv));
  await tv.key("ok");
  await tv.wait(4000);
  await tv.shot("4-sources");
  console.log("sources:", await text(tv));
  await tv.key("ok");
  await tv.wait(6000);
  await tv.shot("5-player");
  const v = () =>
    tv.js(
      "(()=>{const v=document.querySelector('video');return v?JSON.stringify({t:v.currentTime,w:v.videoWidth,paused:v.paused,err:v.error&&v.error.message}):'none'})()"
    );
  console.log("video:", await v());
  await tv.wait(2000);
  console.log("video:", await v());
  await tv.key("back", 2, 900);
  await tv.wait(1000);
  await tv.shot("6-back");
  console.log("back:", await text(tv));
};
