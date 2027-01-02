/**
 * Home as it looks when the app starts, kept as finished markup. boot-guard.js shows it before the app itself has been
 * read; the real page takes over once the same pictures stand in it. Not kept where the app asks for a profile or a PIN first.
 */
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { LocalStore } from "../../../core/storage/localStore.js";
import { I18n } from "../../../i18n/index.js";
import { logoAddress, spotAddress } from "./pictures.js";
import { isServiceArt } from "./serviceArt.js";
import { PosterLook } from "./posterLook.js";
import { RowStage, cardPicture } from "./rowStage.js";
import { widePictureOf } from "./spotlightPick.js";
import { Spotlights } from "./spotlights.js";

/** Read by boot-guard.js, which knows its name and shape. */
const KEY = "nuvio.homePicture";
const FORMAT = 2;
const LONGEST_WAIT_MS = 1500;
const CARDS = 6;

const picture = (className, src) => {
  const image = document.createElement("img");
  image.className = className;
  image.alt = "";
  // As an attribute only: nothing is loaded for a picture nobody sees yet.
  image.setAttribute("src", src);
  return image;
};

/** Without its pictures nothing is loaded while the page is only written down. */
const bare = (item) => ({ ...item, poster: "", background: "", landscapePoster: "", logo: "" });

function markup(rows, item, menu) {
  const paper = document.implementation.createHTMLDocument("");
  const page = paper.importNode(menu.closest(".cp-page").cloneNode(false), false);
  page.classList.add("in-rows");
  PosterLook.writeOn(page);
  const stage = new RowStage({ spot: true });
  stage.rows = rows.map((row) => ({ ...row, items: row.items.map(bare) }));
  stage.setSpot(bare(item));
  stage.draw(false);
  clearTimeout(stage.frame.timer);
  const stageNodes = paper.importNode(stage.node, true);
  stage.destroy();
  stageNodes.querySelectorAll(".cp-row").forEach((node, at) => {
    const cards = [...node.querySelectorAll(".cp-card:not(.waiting)")];
    cards.forEach((card, index) => {
      const poster = cardPicture(rows[at].items[index]);
      if (index >= CARDS) return card.remove();
      if (!poster || isServiceArt(poster)) return;
      card.prepend(paper.importNode(picture("cp-poster", poster), false));
      card.classList.add("drawn");
    });
  });
  stageNodes.querySelector(".cp-spot-picture").append(picture("cp-wide cp-spot-wide", spotAddress(widePictureOf(item))));
  if (item.logo) stageNodes.querySelector(".cp-spot-head").append(picture("cp-spot-logo", logoAddress(item.logo)));
  else stageNodes.querySelector(".cp-spot").classList.add("letters");
  const words = paper.importNode(menu, true);
  words.querySelectorAll(".focused").forEach((one) => one.classList.remove("focused"));
  words.querySelectorAll(".cp-private").forEach((one) => one.classList.add("absent"));
  const edge = getComputedStyle(document.documentElement).getPropertyValue("--edge-color").trim();
  if (edge) page.style.setProperty("--edge-color", edge);
  page.append(stageNodes, words);
  return page.outerHTML;
}

const activeId = () => String(ProfileManager.getActiveProfileId() || "1");

/** The same question as shouldShowProfileSelection in app.js, for the next start. */
const opensAtHome = (id) =>
  !ProfileGuard.asksAtStart(id) &&
  ProfileManager.isRememberLastProfileEnabled() && ProfileManager.hasEverSelectedProfile();

/** Whose start was written down since the app was opened. */
let kept = null;

const guard = () => globalThis.NuvioBootGuard;

export const HomePicture = {
  /** Writes down what the start of Home looks like with [rows], unless what is kept says the same. */
  keep(rows, menu, changed) {
    const id = activeId();
    if (!opensAtHome(id)) return HomePicture.forget();
    if (!changed && kept === id && LocalStore.get(KEY, null)) return;
    // The next start has another title in the spotlight than this one.
    const spot = Spotlights.next("home", rows);
    if (!spot) return HomePicture.forget();
    kept = id;
    LocalStore.set(KEY, { format: FORMAT, profile: id, width: innerWidth, locale: I18n.getLocale(), spot, html: markup(rows.slice(0, 2), spot, menu) });
  },

  /** The title in its spotlight, while it stands there. */
  spot: () => (HomePicture.standing() && LocalStore.get(KEY, null)?.spot) || null,

  forget: () => LocalStore.remove(KEY),

  /** Whether it covers the screen now. */
  standing: () => guard()?.isHomePicture?.() === true,

  /** Calls [done] with the keys pressed meanwhile, once the page in [stage] looks as the picture does. */
  handOver(stage, done) {
    const since = Date.now();
    const look = () => {
      const { spot, row } = stage;
      const cards = row ? [...(stage.built.get(row.key)?.cards.values() || [])].slice(0, 3) : [];
      const drawn = cards.length > 0 && cards.every(({ node }) => node.classList.contains("drawn"));
      if ((drawn && spot.complete) || Date.now() - since > LONGEST_WAIT_MS) return done(guard().takeHomePicture());
      setTimeout(look, 30);
    };
    look();
  }
};

// Another limit, or the app no longer starts at Home: the picture goes at once, not with the next visit.
LocalStore.watch("profileGuards", HomePicture.forget);
["profiles", "openWithLastProfile"].forEach((key) =>
  LocalStore.watch(key, () => {
    if (!opensAtHome(activeId())) HomePicture.forget();
  })
);
