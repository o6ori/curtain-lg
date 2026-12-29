/** What was left half watched and which episodes come next, worked out by the base's own code. */
import { LayoutPreferences } from "../../../data/local/layoutPreferences.js";
import { watchProgressRepository } from "../../../data/repository/watchProgressRepository.js";
import { watchedItemsRepository } from "../../../data/repository/watchedItemsRepository.js";
import { HomeScreen } from "../home/homeScreen.js";
import { collectCompletedEpisodeSeeds, isActiveSeriesResume } from "../home/continueWatchingResumeRules.js";
import { CW_MAX_VISIBLE_ITEMS } from "../home/homeConstants.js";
import { sortContinueWatchingItemsForDisplay } from "../home/homeScreenHelpers-07-map-absolute-watched-episode-keys.js";
import { selectContinueWatchingDisplayItems } from "../home/homeScreenHelpers-09-normalize-continue-watching-item.js";
import { isLiveContinueWatchingItem } from "../home/liveContinueWatching.js";

/** The old Home page's knowledge without its page. */
const helper = Object.create(HomeScreen, { container: { value: null, writable: true } });

const listOf = (promise) => promise.then((list) => (Array.isArray(list) ? list : []), () => []);

async function read() {
  const prefs = LayoutPreferences.get();
  helper.layoutPrefs = prefs;
  if (prefs.continueWatchingEnabled === false) return [];
  const [everything, recent, watchedItems] = await Promise.all([
    listOf(watchProgressRepository.getAllForContinueWatching()),
    listOf(watchProgressRepository.getRecent(CW_MAX_VISIBLE_ITEMS, { enrichMetadata: false })),
    listOf(watchedItemsRepository.getAll(2000))
  ]);
  const allProgress = everything.filter((entry) => !isLiveContinueWatchingItem(entry));
  const seeds = collectCompletedEpisodeSeeds(allProgress, watchedItems);
  const started = recent.filter(
    (entry) => !isLiveContinueWatchingItem(entry) && isActiveSeriesResume(entry, seeds, prefs.nextUpFromFurthestEpisode !== false)
  );
  const known = await helper.enrichContinueWatching(started, { allProgress, watchedItems });
  return selectContinueWatchingDisplayItems(sortContinueWatchingItemsForDisplay(known, prefs.continueWatchingSortMode).slice(0, CW_MAX_VISIBLE_ITEMS));
}

function open(entry) {
  helper.layoutPrefs = LayoutPreferences.get();
  return helper.openContinueWatchingSelection(entry);
}

/** What the page is given that [entry] opens to play at once, or null when it doesn't. */
function playParams(entry) {
  helper.layoutPrefs = LayoutPreferences.get();
  return helper.pageParamsOfCard(entry);
}

/** It is large and Home can stand without it, so it is read once the first rows are there; see lateParts.js. */
export const ContinueWatching = { read, open, playParams };
