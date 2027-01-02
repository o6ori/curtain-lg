/** The title in the spotlight of Home, Shows and Movies: another one at each start of the app, and the same while it runs. */
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { LocalStore } from "../../../core/storage/localStore.js";
import { WatchedItemsStore } from "../../../data/local/watchedItemsStore.js";
import { candidates, nameOf, pick, widePictureOf } from "./spotlightPick.js";
import { learnFacts } from "./titleFacts.js";

/** Read and written per profile: the names shown lately, the last one last. */
const KEY = "curtainSpotlights";
const REMEMBERED = 36;
/** So many titles are asked about when no list came with wide pictures. */
const ASKED_ABOUT = 4;

const profile = () => String(ProfileManager.getActiveProfileId() || "1");
const recent = () => LocalStore.get(KEY, {})?.[profile()] || [];

let owner = "";
/** page to title, or to null where there is none to show. */
const chosen = new Map();
const asking = new Set();

function belongToProfile() {
  if (owner === profile()) return;
  owner = profile();
  chosen.clear();
  asking.clear();
}

function choose(rows, taken) {
  const seen = new Set(WatchedItemsStore.listForProfile(profile()).map((item) => item.contentId));
  rows.find((row) => row.key === "continue_watching")?.items.forEach((item) => seen.add(item.id));
  return pick(rows, { recent: recent(), taken, seen: (item) => seen.has(item.id) });
}

const others = (page) => [...chosen].filter(([name, item]) => name !== page && item).map(([, item]) => nameOf(item));

function take(page, item) {
  chosen.set(page, item);
  const names = recent().filter((name) => name !== nameOf(item));
  LocalStore.set(KEY, { ...LocalStore.get(KEY, {}), [profile()]: [...names, nameOf(item)].slice(-REMEMBERED) });
  return item;
}

export const Spotlights = {
  /**
   * The title for [page], null when it has none to show, undefined while that isn't known yet; [again] is told when it is.
   * [given] is the one that stands there already.
   */
  of(page, rows, { given = null, again = () => {} } = {}) {
    belongToProfile();
    if (chosen.has(page)) return chosen.get(page);
    if (given) return take(page, given);
    const item = choose(rows, others(page));
    if (item) return take(page, item);
    if (!rows.length || rows.some((row) => !row.items.length)) return undefined;
    if (asking.has(page)) return undefined;
    asking.add(page);
    const asked = owner;
    void Promise.all(candidates(rows).slice(0, ASKED_ABOUT).map((one) => learnFacts(one).then(() => one))).then((known) => {
      if (asked !== owner) return;
      asking.delete(page);
      const pictured = known.find(widePictureOf);
      if (pictured) take(page, pictured);
      else chosen.set(page, null);
      again();
    });
    return undefined;
  },

  /** What [page] could start with next time. */
  next(page, rows) {
    belongToProfile();
    return choose(rows, [...chosen.values()].filter(Boolean).map(nameOf));
  }
};

// Another age limit: what stands there may be over it.
ProfileGuard.watch(() => (owner = ""));
