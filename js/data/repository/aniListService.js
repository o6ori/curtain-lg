/**
 * AniList, asked by the Fire TV app's own code in the shared part. Here is only what the page needs at once: whether a
 * profile is signed in, which is remembered so that a film may end before the shared code has started.
 */
import { SharedCore } from "../../core/shared/sharedCore.js";
import { LocalStore } from "../../core/storage/localStore.js";
import { ProfileManager } from "../../core/profile/profileManager.js";

const KEY = "aniListAccounts";
const COMPLETION_BAR_PERCENT = 80;
const here = () => String(ProfileManager.getActiveProfileId() || "1");
const accounts = () => LocalStore.get(KEY, null) || {};

let following = null;
let onEnded = () => {};

function remember(now) {
  const { [here()]: before, ...others } = accounts();
  if (JSON.stringify(before) !== JSON.stringify(now)) LocalStore.set(KEY, now ? { ...others, [here()]: now } : others);
}

const mediaOf = (item) => ({
  id: String(item.contentId || item.itemId || item.imdbId || ""),
  type: item.contentType || item.itemType || "movie",
  videoId: item.videoId || null,
  title: item.title || null,
  year: item.year || null,
  season: item.season ?? item.seasonNumber ?? null,
  episode: item.episode ?? item.episodeNumber ?? null
});

export const AniListService = {
  /** Follows who is signed in. [ended] is called once when AniList took a sign-in back. */
  follow(ended) {
    if (ended) onEnded = ended;
    following ||= SharedCore.ready()
      .then((core) =>
        core.aniList(
          ({ signedIn, name, ended: over }) => remember(signedIn || over ? { signedIn, name, ended: over } : undefined),
          () => onEnded()
        )
      )
      .catch(() => (following = null));
    return following;
  },

  /** { signedIn, name, ended } */
  account: () => accounts()[here()] || { signedIn: false, name: "", ended: false },
  isAuthenticated: () => AniListService.account().signedIn === true,
  watch: (tell) => LocalStore.watch(KEY, tell),

  async signIn(token) {
    void AniListService.follow();
    return (await SharedCore.ready()).signInToAniList(token);
  },
  async signOut() {
    await (await SharedCore.ready()).signOutOfAniList();
    // The news of it comes from the other thread a moment after this answer, and the page is drawn with this.
    remember(undefined);
  },

  /** Marks set by hand. AniList keeps how far somebody got, so taking a mark away changes nothing there. */
  watched: async (items) => (await SharedCore.ready()).aniListWatched(items.map(mediaOf)),
  rate: async (media, rating) => (await SharedCore.ready()).aniListRate(mediaOf(media), rating)
};

/** AniList has no "watching now", so only the end of an episode or a film is sent. */
export const AniListScrobbleService = {
  isEnabled: () => AniListService.isAuthenticated(),
  start() {},
  pause() {},
  stop(context) {
    const end = Number(context?.progressPercent);
    if (context?.isLive || !(end >= COMPLETION_BAR_PERCENT || (context?.contentEndPercent && end >= context.contentEndPercent))) return;
    void AniListService.watched([context]).catch((error) => console.warn("AniList was not told", error?.message || error));
  },
  cancel() {}
};
