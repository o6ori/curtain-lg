/**
 * Emptying this TV. Much of the app holds what it read, and would write it back, so it is only asked for here, the app
 * starts again, and it is done before anything else has read a thing.
 */
import { saveSafetyCopy } from "./safetyCopy.js";

const ASKED = "curtainClearTv";
/** The TV itself, not what somebody did on it. */
const KEPT = ["nuvio_web_installation_id", "appLocale", "nuvio.tvMeasuredTier"];
const DATABASES = [
  "nuvio_profile_scoped_store",
  "nuvio_plugin_code_cache",
  "nuvio_member_asset_cache",
  "nuvio_home_catalog_cache",
  "nuvio_trakt_progress_cache",
  "nuvio_local_store_backup",
  "nuvio_auth_session_backup",
  "curtainShared"
];

/** [session] is the sign-in to go on with; [copyFor] says to keep a copy first, and why. */
export function askToClearTv({ session = null, copyFor = null } = {}, storage = globalThis.localStorage) {
  storage.setItem(ASKED, JSON.stringify({ session, copyFor }));
}

const remove = (name, factory) =>
  new Promise((done) => {
    try {
      const request = factory.deleteDatabase(name);
      request.onsuccess = request.onerror = request.onblocked = () => done();
      setTimeout(done, 3000);
    } catch (_) {
      done();
    }
  });

/** True when the TV was emptied; the app has to start again then. */
export async function clearTvIfAsked(storage = globalThis.localStorage, factory = globalThis.indexedDB, copy = saveSafetyCopy) {
  let asked;
  try {
    asked = JSON.parse(storage.getItem(ASKED) || "null");
  } catch (_) {
    asked = null;
  }
  if (!asked) return false;
  if (asked.copyFor) await copy(asked.copyFor, storage).catch(() => false);
  const kept = KEPT.map((key) => [key, storage.getItem(key)]).filter(([, value]) => value !== null);
  // The word stays until the end, so a TV that is switched off half way goes on with it.
  Array.from({ length: storage.length }, (_, index) => storage.key(index)).forEach((key) => key !== ASKED && storage.removeItem(key));
  if (factory) await Promise.all(DATABASES.map((name) => remove(name, factory)));
  kept.forEach(([key, value]) => storage.setItem(key, value));
  if (asked.session) {
    storage.setItem("access_token", asked.session.accessToken);
    storage.setItem("refresh_token", asked.session.refreshToken);
  }
  storage.removeItem(ASKED);
  return true;
}
