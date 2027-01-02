// My List: films and shows, its filters, a title taken off it, and an empty list. LOOK=wide|large|round|small also tries the poster card settings on Home.
import { options as rows } from "./rows.mjs";

const LOOKS = {
  none: {},
  wide: { modernLandscapePostersEnabled: true, posterCardCornerRadiusDp: 12 },
  named: { modernLandscapePostersEnabled: true, alwaysShowLandscapeClearlogo: true },
  large: { posterCardWidthDp: 140, posterCardCornerRadiusDp: 16 },
  small: { posterCardWidthDp: 104, posterCardCornerRadiusDp: 4 }
};
const look = LOOKS[process.env.LOOK || "none"];
const list = (look) => {
  if (localStorage.getItem("listed")) return;
  localStorage.setItem("listed", "1");
  const base = window.__TV_TEST_BASE__ + "/fx/img";
  const names = ["Harbor Lights", "Nine Winters", "Glass Orchard", "Low Tide", "Night Ferry", "Copper Sky", "The Long Room", "Salt Road", "Paper Moons"];
  localStorage.setItem("savedLibraryItems", JSON.stringify(names.map((title, n) => ({
    profileId: "1", contentId: n === 1 ? "tt9100000" : `tt9${n % 3 ? 1 : 2}0000${n}`, contentType: n % 3 ? "movie" : "series", title, poster: `${base}/poster/${n}.svg`, background: `${base}/wide/${n}.svg`, updatedAt: Date.now() - n * 60000
  }))));
  localStorage.setItem("layoutPreferences", JSON.stringify(look));
};
export const options = { ...rows, init: `${rows.init};(${list})(${JSON.stringify(look)});` };

export default async (tv) => {
  const say = async (what) =>
    console.log(what, "->", await tv.js(`(()=>{const p=document.getElementById('myList');const on=p.querySelector('.sr-focus .cp-card-name');const m=p.querySelector('.cp-menu-item.focused');
      return [...p.querySelectorAll('.sr-card .cp-card-name')].map(n=>n.textContent).join(', ')+' | '+(m?'menu '+m.dataset.route:on?on.textContent:(p.querySelector('.fy-focus')||{}).textContent)+' | '+p.querySelector('.cp-note').textContent})()`));
  await tv.open();
  await tv.until("document.querySelector('#home .cp-spot-wide')", 20000).catch((e) => console.log(e.message));
  await tv.wait(2500);
  await tv.shot("m0-home");
  await tv.key("down");
  await tv.wait(700);
  await tv.key("down");
  await tv.wait(900);
  await tv.key("down");
  await tv.wait(900);
  await tv.shot("m1-rows");
  console.log("bookmarks:", await tv.js("document.querySelectorAll('#home .cp-saved').length"));
  if (process.env.LOOK) return;
  await tv.key("back");
  await tv.key("right", 3);
  await tv.key("ok");
  await tv.wait(1500);
  await tv.shot("m2-list");
  await say("opened");
  await tv.key("right");
  await tv.key("down");
  await say("right, down");
  await tv.key("up", 2);
  await tv.key("right", 2);
  await tv.wait(500);
  await tv.shot("m3-shows");
  await say("shows");
  await tv.key("down");
  await tv.hold("ok", 1100);
  await tv.wait(700);
  await tv.shot("m4-options");
  await tv.key("down");
  await tv.key("ok");
  await tv.wait(1500);
  await tv.shot("m5-after");
  await say("after the menu");
  await tv.js("localStorage.setItem('savedLibraryItems','[]')");
  await tv.key("back");
  await tv.key("left", 3);
  await tv.key("ok");
  await tv.wait(900);
  await tv.key("back");
  await tv.key("right", 3);
  await tv.key("ok");
  await tv.wait(1500);
  await tv.shot("m6-empty");
  await say("empty");
  await tv.key("back");
  await tv.wait(900);
  console.log("back:", await tv.js("location.hash+' '+document.querySelector('#home').className"));
};
