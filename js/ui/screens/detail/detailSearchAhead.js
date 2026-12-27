/** Looks for the sources of what Play would start while a title's page is open, as the Fire TV app does. */
import { PlayerSettingsStore } from "../../../data/local/playerSettingsStore.js";
import { streamRepository } from "../../../data/repository/streamRepository.js";
import { detailShuffleSettings } from "./detailEpisodeShuffle.js";
import { isSeriesDetailMeta, resolvePlayableDetailType } from "./metaDetailsScreenHelpers-02-has-in-progress-simkl-movie-progress.js";
import { resolveMovieStreamIdentity } from "./movieStreamIdentity.js";

// The page is drawn first, and a title that is only passed by is not searched for.
const AFTER_MS = 300;

/** What the stream page asks for when Play is pressed now, or null when that isn't known. */
export function playTarget(screen) {
  if (!screen.meta) return null;
  // The stream page asks in lower case, and the same question has to be asked here.
  const type = String(resolvePlayableDetailType(screen.params?.itemType || screen.meta?.type, screen.meta) || "movie").toLowerCase();
  if (isSeriesDetailMeta(screen.meta, screen.episodes)) {
    if (detailShuffleSettings(screen).enabled && !screen.nextEpisodeToWatch) return null;
    const episode = screen.episodeOfPlay();
    if (!episode?.id) return null;
    const itemId = String(screen.params?.itemId || "");
    return { type, videoId: String(episode.id), options: { itemId, season: episode.season ?? null, episode: episode.episode ?? null } };
  }
  const { itemId, videoId } = resolveMovieStreamIdentity(screen.meta, screen.params);
  return videoId ? { type, videoId, options: { itemId: String(itemId || ""), season: null, episode: null } } : null;
}

export const detailSearchAhead = {
  episodeOfPlay() {
    return this.nextEpisodeToWatch || this.episodes?.find((entry) => entry.season === this.selectedSeason) || this.episodes?.[0] || null;
  },
  searchAheadOfPlay() {
    clearTimeout(this.searchAheadTimer);
    this.searchAheadTimer = setTimeout(() => {
      const target = PlayerSettingsStore.get().searchBeforePlay === false ? null : playTarget(this);
      const key = target && JSON.stringify([target.type, target.videoId]);
      if (!target || key === this.searchAheadKey) return;
      this.stopSearchAhead();
      this.searchAheadKey = key;
      this.endSearchAhead = streamRepository.searchAhead(target.type, target.videoId, target.options);
    }, AFTER_MS);
  },
  stopSearchAhead() {
    clearTimeout(this.searchAheadTimer);
    this.searchAheadKey = null;
    this.endSearchAhead?.();
    this.endSearchAhead = null;
  }
};
