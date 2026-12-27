/**
 * Home as it looks when the app starts, kept as finished markup. boot-guard.js shows it before the app itself has been
 * read; the real page takes over once the same pictures stand in it. Not kept where the app asks for a profile or a PIN first.
 */
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { LocalStore } from "../../../core/storage/localStore.js";
import { I18n } from "../../../i18n/index.js";
import { logoAddress, posterAddress, wideAddress } from "./pictures.js";
import { isServiceArt } from "./serviceArt.js";
import { RowStage } from "./rowStage.js";

/** Read by boot-guard.js, which knows its name and shape. */
const KEY = "nuvio.homePicture";
const FORMAT = 1;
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

function markup(rows, menu) {
  const paper = document.implementation.createHTMLDocument("");
  const page = paper.importNode(menu.closest(".cp-page").cloneNode(false), false);
  page.classList.add("in-rows");
  const stage = new RowStage({});
  stage.rows = rows.map((row) => ({ ...row, items: row.items.map(bare) }));
  stage.draw(false);
  clearTimeout(stage.frame.timer);
  const [item] = rows[0].items;
  const stageNodes = paper.importNode(stage.node, true);
  stage.destroy();
  stageNodes.querySelectorAll(".cp-row").forEach((node, at) => {
    const cards = [...node.querySelectorAll(".cp-card:not(.waiting)")];
    cards.forEach((card, index) => {
      const poster = posterAddress(rows[at].items[index].poster);
      if (index >= CARDS) return card.remove();
      if (!poster || isServiceArt(poster)) return;
      card.prepend(paper.importNode(picture("cp-poster", poster), false));
      card.classList.add("drawn");
    });
  });
  const wide = wideAddress(item.background || item.landscapePoster);
  if (wide && !isServiceArt(wide)) stageNodes.querySelector(".cp-picture").append(picture("cp-wide", wide));
  const title = stageNodes.querySelector(".cp-title");
  if (item.logo) title.append(picture("cp-logo", logoAddress(item.logo)));
  else title.classList.add("letters");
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
  !((LocalStore.get("profiles", null) || []).length > 1 && !(ProfileManager.isRememberLastProfileEnabled() && ProfileManager.hasEverSelectedProfile()));

const guard = () => globalThis.NuvioBootGuard;

export const HomePicture = {
  /** Writes down what the start of Home looks like with [rows], unless what is kept says the same. */
  keep(rows, menu, changed) {
    const id = activeId();
    if (!opensAtHome(id)) return HomePicture.forget();
    if (!changed && LocalStore.get(KEY, null)) return;
    LocalStore.set(KEY, { format: FORMAT, profile: id, width: innerWidth, locale: I18n.getLocale(), html: markup(rows.slice(0, 2), menu) });
  },

  forget: () => LocalStore.remove(KEY),

  /** Whether it covers the screen now. */
  standing: () => guard()?.isHomePicture?.() === true,

  /** Calls [done] with the keys pressed meanwhile, once the page in [stage] looks as the picture does. */
  handOver(stage, done) {
    const since = Date.now();
    const look = () => {
      const { frame, row } = stage;
      const sheet = frame.sheets.get(frame.shown);
      const cards = row ? [...(stage.built.get(row.key)?.cards.values() || [])].slice(0, 3) : [];
      const drawn = cards.length > 0 && cards.every(({ node }) => node.classList.contains("drawn"));
      const complete = sheet && (sheet.pictureShown || !(sheet.item.background || sheet.item.landscapePoster)) && (sheet.logoShown || !sheet.item.logo);
      if ((drawn && complete) || Date.now() - since > LONGEST_WAIT_MS) return done(guard().takeHomePicture());
      setTimeout(look, 30);
    };
    look();
  }
};

// Another limit, or the app no longer starts at Home: the picture goes at once, not with the next visit.
LocalStore.watch("profileGuards", HomePicture.forget);
["profiles", "rememberLastProfile"].forEach((key) =>
  LocalStore.watch(key, () => {
    if (!opensAtHome(activeId())) HomePicture.forget();
  })
);
