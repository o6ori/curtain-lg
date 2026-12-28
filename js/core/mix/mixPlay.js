/**
 * The episode a mix is playing. The sources page and the player say here how it went, and lead back to the page of the
 * mix, which tells the shared code and goes on from there (ScoutMixSession.kt).
 */
let now = null;

const WATCHED_FROM = 0.9;

export const MixPlay = {
  start: ({ mixId, contentId, videoId }) => (now = { mixId, contentId, videoId, how: "left" }),
  /** Whether what [params] of a page name is the episode of the mix. */
  matches: (params) => Boolean(now && params && params.itemId === now.contentId && params.videoId === now.videoId),
  /** [how]: "left", "watched", "ended" or "nolinks". */
  report(how) {
    if (now) now.how = how;
  },
  /** Left before the end counts as watched where the app counts it so. */
  left(seconds, duration) {
    if (now?.how === "left" && duration > 0 && seconds / duration >= WATCHED_FROM) now.how = "watched";
  },
  page: () => ({ page: "mix", id: now?.mixId }),
  /** How the episode of the mix [mixId] went, once. */
  take(mixId) {
    const done = now?.mixId === mixId ? now : null;
    if (done) now = null;
    return done;
  }
};
