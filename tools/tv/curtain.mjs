// Curtain's own rows with a stand-in for TMDB, half watched titles, a held key, the end of a row, the menu of a title.
import { tmdb } from "../../shared/test/tmdb.mjs";
import { names, svg } from "./fixture.mjs";
import { options as walk } from "./walk.mjs";
const day = 86_400_000;
const invented = (day) => {
  if (localStorage.getItem("made")) return;
  localStorage.setItem("made", "1");
  localStorage.setItem("curtainTmdbKey", JSON.stringify("0123456789abcdef0123456789abcdef"));
  const now = Date.now();
  const base = window.__TV_TEST_BASE__ + "/fx/img";
  const half = (id, type, n, more) => ({
    profileId: "1", contentId: id, contentType: type, videoId: id, title: ["Harbor Lights", "Nine Winters"][n], poster: `${base}/poster/${n}.svg`, background: `${base}/wide/${n}.svg`,
    positionMs: 1800000, durationMs: 5400000, updatedAt: now - n * 3600000, ...more
  });
  localStorage.setItem("watchProgressItems", JSON.stringify([half("tt9100000", "movie", 0), half("tt9200001", "series", 1, { videoId: "tt9200001:1:2", season: 1, episode: 2, episodeTitle: "Part 2" })]));
  localStorage.setItem("watchedItems", JSON.stringify([101, 103, 105, 107, 109, 102, 104, 106, 108].map((n, i) => ({
    profileId: "1", contentId: `tt${n}`, contentType: n % 2 ? "movie" : "series", title: `Title ${n}`, watchedAt: now - i * day, season: n % 2 ? null : 1, episode: n % 2 ? null : 1
  }))));
};
export const options = {
  init: `${walk.init};(${invented})(${day});`,
  outside(url) {
    const picture = url.match(/image\.tmdb\.org\/t\/p\/w(\d+)[^/]*\/([pb])(\d+)/);
    if (picture) return { type: "image/svg+xml", body: picture[2] === "p" ? svg(342, 513, Number(picture[3]), names[picture[3] % 20]) : svg(1280, 720, Number(picture[3]), "") };
    const answer = url.includes("api.themoviedb.org") && tmdb(url);
    return answer ? { type: "application/json", body: JSON.stringify(answer) } : null;
  }
};
const say = (tv) =>
  tv.js(`(()=>{const y=n=>n.getBoundingClientRect();const rows=[...document.querySelectorAll('.cp-row')].sort((a,b)=>y(a).top-y(b).top).filter(n=>y(n).top>100&&y(n).top<1080).map(n=>n.firstChild.textContent);
  const on=document.querySelector('.cp-title.on .cp-name');const word=document.querySelector('.cp-menu-item.focused');
  return location.hash+' '+(document.querySelector('.cp-menu-item.here')||{}).textContent+' | '+rows.join(' / ')+' | '+(word?'menu: '+(word.textContent||word.dataset.route):'title: '+(on&&on.textContent))})()`);
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(1500);
  await tv.shot("c1-home");
  // The picks are made once the page has been up for a while and the remote lies still.
  await tv.until("[...document.querySelectorAll('.cp-row-title')].some(n=>/New for you|Picked/.test(n.textContent))", 30000).catch((e) => console.log(e.message));
  await tv.wait(2500);
  for (let i = 0; i < 9; i += 1) {
    console.log(await say(tv));
    if (i === 3) await tv.shot("c2-row");
    await tv.key("down");
    await tv.wait(900);
  }
  await tv.shot("c3-deep");
  await tv.key("back");
  await tv.key("right");
  await tv.key("ok");
  await tv.wait(2000);
  await tv.shot("c4-shows");
  for (let i = 0; i < 4; i += 1) {
    console.log(await say(tv));
    await tv.key("down");
    await tv.wait(800);
  }
  await tv.key("back");
  await tv.key("right");
  await tv.key("ok");
  await tv.wait(2000);
  await tv.shot("c5-movies");
  await tv.key("left");
  console.log("left at the start:", await say(tv));
  for (let i = 0; i < 10; i += 1) await tv.key("right", 1, 300);
  await tv.wait(500);
  console.log("ten right in the Top 10:", await say(tv));
};
