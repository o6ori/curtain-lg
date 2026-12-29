/**
 * What the page of a title shows, fetched while the remote rests on it, so that the page is whole the moment it opens
 * (ReadyTitles.kt on the Fire TV). Nothing is searched for here and nothing is played.
 */
import { TmdbSettingsStore } from "../../../data/local/tmdbSettingsStore.js";
import { PlayerSettingsStore } from "../../../data/local/playerSettingsStore.js";
import { streamRepository } from "../../../data/repository/streamRepository.js";
import { playTarget } from "./detailSearchAhead.js";
import { BoundedCache } from "../../../core/util/boundedCache.js";
import { Router } from "../../navigation/router.js";
import { ScreenUtils } from "../../navigation/screen.js";
import { drawn, park } from "../../navigation/parked.js";
import { extractCast } from "./metaDetailsScreenHelpers-03-meta-with-route-external-ids.js";

const KEPT = 12;
const KEEP_MS = 10 * 60 * 1000;
/** Cast pictures that stand on the first screen of the page. */
const FACES = 8;

/** Parts that are put into the page one frame after the other, so that a press never waits for all of them. */
const PARTS = ["#detailSeasonRowMount", "#detailEpisodeTrackMount", "#detailInsightSectionMount", "#detailCommentsSectionMount", "#detailCompanySectionsMount"];
const NOTHING = () => {};
/** What a page does besides showing its title; the one that is built ahead leaves it be. */
const NOT_AHEAD = [
  "bindDetailChrome",
  "showEpisodeWords",
  "scheduleEpisodeVirtualizationSync",
  "refreshLibraryMembership",
  "refreshRatingSource",
  "maybeAutoOpenContinueWatchingStream",
  "maybePlayOnLoad",
  "searchAheadOfPlay",
  "refreshTrailerSource",
  "loadTraktComments",
  "loadDetailEnrichments",
  "applyPreferredEpisodeFocus",
  "cancelTraktCommentsRequest"
];
/** Every drawing of the loading sign has a number of its own. */
const same = (markup) => markup.replace(/nuvio-loading-gradient-\d+/g, "");
const NO_PAGE = { contains: () => false, querySelector: () => null, querySelectorAll: () => [] };
/** A card that is only passed by is not searched for. */
const SEARCH_AFTER_MS = 700;
const SEARCH_KEPT_MS = 60 * 1000;
let building = 0;
let searched = { key: null, end: null };

const ready = new BoundedCache(KEPT);
const keyOf = (params) => [params?.itemType, params?.itemId, params?.addonBaseUrl || "", JSON.stringify(TmdbSettingsStore.get())].join("|");

function fetchPicture(url) {
  if (/^https?:/i.test(url || "")) new Image().src = url;
}

export const detailAhead = {
  /** [params] are the ones the page would be opened with. */
  prepare(params) {
    const key = keyOf(params);
    if (!params?.itemId) return Promise.resolve();
    const known = ready.get(key);
    if (known && Date.now() - known.at < KEEP_MS) return known.whole;
    // Not the page itself: a stand-in that knows its ways and has nothing of its own on the screen.
    const stand = Object.create(this, {
      params: { value: { ...params }, writable: true },
      container: { value: null, writable: true },
      meta: { value: null, writable: true },
      episodes: { value: [], writable: true },
      moreLikeThisSource: { value: null, writable: true },
      detailTmdbId: { value: null, writable: true }
    });
    const entry = { at: Date.now(), facts: null };
    entry.whole = (async () => {
      const itemId = await stand.resolveCanonicalDetailItemId(params.itemId, params.itemType);
      const answer = await stand.readDetailMeta({ itemId, itemType: params.itemType || "movie", sourceItemId: params.itemId });
      if (answer?.status !== "success") return ready.delete(key);
      const base = answer.data;
      const [meta, moreLikeThis] = await Promise.all([stand.enrichMeta(base), stand.fetchMoreLikeThis(base)]);
      const [collection, trailer] = await Promise.all([stand.fetchMovieCollection(meta).catch(() => null), stand.resolvePreferredTrailerSource(meta).catch(() => null)]);
      entry.facts = { base, meta, moreLikeThis, moreLikeThisSource: stand.moreLikeThisSource, collection, trailer, tmdbId: stand.detailTmdbId };
      [meta.background, meta.logo, ...(extractCast(meta) || []).slice(0, FACES).map((person) => person.photo)].forEach(fetchPicture);
    })().catch((error) => {
      ready.delete(key);
      console.warn("A title could not be prepared", error);
    });
    ready.set(key, entry);
    return entry.whole;
  },

  /** Builds the page of [params] beside the screen. A press of the remote ends it with [stopBuilding]. */
  async build(params) {
    const container = document.getElementById("detail");
    // What changed since shows when the page is opened, which looks everything up again.
    if (container.standing?.key === keyOf(params)) return;
    const run = (building += 1);
    await this.prepare(params);
    const gone = () => run !== building || Router.getCurrent() === "detail";
    if (gone() || !this.preparedFacts(params)) return;
    let markup = null;
    const stand = this.standIn(params);
    stand.writePage = (page) => (markup = page);
    await stand.loadDetail();
    if (gone() || !markup) return;
    const page = document.createElement("template");
    page.innerHTML = markup;
    const parts = PARTS.map((name) => page.content.querySelector(name)).filter(Boolean);
    const contents = parts.map((part) => [...part.childNodes]);
    parts.forEach((part) => (part.textContent = ""));
    container.standing = null;
    container.textContent = "";
    park(container);
    container.append(page.content);
    for (const [at, part] of parts.entries()) {
      await drawn();
      if (gone()) return;
      part.append(...contents[at]);
    }
    stand.container = container;
    ScreenUtils.indexFocusables(container);
    container.querySelector(".movie-detail-content .focusable, .focusable")?.classList.add("focused");
    stand.dressPage();
    container.standing = { key: keyOf(params), markup: same(markup) };
  },

  /** Not the page itself: it works out the same and leaves everything else be. */
  standIn(params) {
    const stand = Object.create(this);
    NOT_AHEAD.forEach((name) => (stand[name] = NOTHING));
    stand.container = NO_PAGE;
    stand.startAfresh({ ...params });
    return stand;
  },

  /**
   * Looks for the sources of a card that plays at once when it is pressed. Only the search: nothing is resolved, and
   * nothing is added to an account.
   */
  async searchFor(params) {
    const run = (building += 1);
    if (PlayerSettingsStore.get().searchBeforePlay === false) return;
    await this.prepare(params);
    await new Promise((done) => setTimeout(done, SEARCH_AFTER_MS));
    if (run !== building) return;
    const stand = this.standIn(params);
    let target = null;
    delete stand.maybeAutoOpenContinueWatchingStream;
    stand.render = NOTHING;
    stand.navigateToStreamScreenForMovie = () => (target = playTarget(stand));
    stand.navigateToStreamScreenForEpisode = (episode) => (target = playTarget(Object.assign(stand, { nextEpisodeToWatch: episode })));
    await stand.loadDetail();
    if (run !== building || !target) return;
    const key = JSON.stringify([target.type, target.videoId]);
    if (key === searched.key) return;
    searched.end?.();
    searched = { key, end: streamRepository.searchAhead(target.type, target.videoId, target.options) };
    setTimeout(() => searched.key === key && (searched = { key: null, end: null }), SEARCH_KEPT_MS);
  },

  stopBuilding() {
    building += 1;
    // Half a page is laid out no further.
    const page = document.getElementById("detail");
    if (!page?.standing && page?.classList.contains("parked")) page.classList.add("asleep");
    searched.end?.();
    searched = { key: null, end: null };
  },

  /** Whether the page of [params] stands ready beside the screen. */
  takeStanding(params) {
    building += 1;
    const { standing } = this.container;
    if (standing?.key === keyOf(params)) return true;
    this.container.standing = null;
    return false;
  },

  /** A page that stands there word for word already stays as it is. */
  writePage(markup) {
    const { standing } = this.container;
    this.container.standing = null;
    if (!standing || standing.markup !== same(markup)) this.container.innerHTML = markup;
  },

  /** What is known already of the title with [params], or null. */
  preparedFacts(params) {
    const known = ready.get(keyOf(params));
    return known && Date.now() - known.at < KEEP_MS ? known.facts : null;
  }
};
