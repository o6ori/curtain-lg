import { TrackerAppStore } from "./data/local/trackerAppStore.js";
import { TmdbKeyStore } from "./data/local/tmdbKeyStore.js";
const runtimeEnv = globalThis.__NUVIO_ENV__ || {};

/** Curtain's own account server. The key is the public one that every copy of the app carries; it opens nothing by itself. */
export const SUPABASE_URL = String(
  runtimeEnv.NUVIO_SUPABASE_URL || "https://frznttpagqjnabdftohp.supabase.co"
).trim();
export const SUPABASE_ANON_KEY = String(
  runtimeEnv.NUVIO_SUPABASE_ANON_KEY || "sb_publishable_TIV3Kff6VgWP3YiU0Zq7eg_3Jr_lNzh"
).trim();
export const SUPABASE_FALLBACK_URL = String(runtimeEnv.NUVIO_SUPABASE_FALLBACK_URL || "").trim();
/** The page behind the sign-in code, where an account is also managed. */
export const TV_LOGIN_WEB_BASE_URL = "https://o6ori.github.io/tv-streaming-app/";
export const DEVICE_LOGIN_WEB_BASE_URL = TV_LOGIN_WEB_BASE_URL;
export const YOUTUBE_PROXY_URL = String(
  runtimeEnv.YOUTUBE_PROXY_URL || "youtube-proxy.html"
).trim();
export const TRAILER_API_URL = String(runtimeEnv.TRAILER_API_URL || "").trim();
export const PARENTAL_GUIDE_API_URL = "";
export const INTRODB_API_URL = String(
  runtimeEnv.INTRODB_API_URL || "https://api.introdb.app/"
).trim();
export const IMDB_RATINGS_API_BASE_URL = String(runtimeEnv.IMDB_RATINGS_API_BASE_URL || "").trim();
export const MDBLIST_API_BASE_URL = String(
  runtimeEnv.MDBLIST_API_BASE_URL || "https://api.mdblist.com/"
).trim();
export const MDBLIST_CLIENT_ID = String(runtimeEnv.MDBLIST_CLIENT_ID || "").trim();
export const AVATAR_PUBLIC_BASE_URL = String(runtimeEnv.AVATAR_PUBLIC_BASE_URL || "").trim();
// Full contributors URL, as NuvioMobile's CONTRIBUTIONS_URL (login/contributions format).
export const CONTRIBUTIONS_URL = String(runtimeEnv.CONTRIBUTIONS_URL || "").trim();
export const SUPPORTERS_API_BASE_URL = String(
  runtimeEnv.SUPPORTERS_API_BASE_URL || ""
).trim();
export const SUPPORT_URL = String(runtimeEnv.SUPPORT_URL || "").trim();
export const SPONSOR_NAMES = String(runtimeEnv.SPONSOR_NAMES || "").trim() || "";
/** The one typed on this TV goes first. */
export const TMDB_API_KEY = TmdbKeyStore.get() || String(runtimeEnv.TMDB_API_KEY || "").trim();
const traktId = () => TrackerAppStore.trakt() || String(runtimeEnv.TRAKT_CLIENT_ID || "").trim();
const simklId = () => TrackerAppStore.simkl() || String(runtimeEnv.SIMKL_CLIENT_ID || "").trim();
/** Typed while the app runs, so whoever uses these reads them each time and keeps no copy. */
export let TRAKT_CLIENT_ID = traktId();
export let SIMKL_CLIENT_ID = simklId();
export function readTrackerIds() {
  TRAKT_CLIENT_ID = traktId();
  SIMKL_CLIENT_ID = simklId();
}
export const TRAKT_CLIENT_SECRET = String(runtimeEnv.TRAKT_CLIENT_SECRET || "").trim();
export const TRAKT_API_URL = "https://api.trakt.tv/";
export const TRAKT_REDIRECT_URI = "urn:ietf:wg:oauth:2.0:oob";
export const SIMKL_API_URL = "https://api.simkl.com";
export const SIMKL_APP_NAME = String(runtimeEnv.SIMKL_APP_NAME || "curtain").trim() || "curtain";
export const ANISKIP_API_URL = String(
  runtimeEnv.ANISKIP_API_URL || "https://api.aniskip.com/v2/"
).trim();
export const ANIME_SKIP_API_URL = String(
  runtimeEnv.ANIME_SKIP_API_URL || "https://api.anime-skip.com/"
).trim();
export const PREMIUMIZE_CLIENT_ID = String(runtimeEnv.PREMIUMIZE_CLIENT_ID || "").trim();
