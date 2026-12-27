/**
 * Emptying this TV. Much of the app holds what it read, and would write it back, so it is only asked for here, the app
 * starts again, and it is done before anything else has read a thing.
 */
import { ACCOUNT_LINK_KEY } from "./accountLink.js";
import { keptCopies, putBack, saveSafetyCopy } from "./safetyCopy.js";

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

/** The copy made at [at] takes the place of what is on this TV. Whoever is signed in stays so. */
export function askToRestore(at, storage = globalThis.localStorage) {
  storage.setItem(ASKED, JSON.stringify({ restore: at }));
}

/** The sign-in with whose TV it is. */
const SIGN_IN = ["access_token", "refresh_token", ACCOUNT_LINK_KEY];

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

/** The word stays until the end, so a TV that is switched off half way goes on with it. */
async function empty(storage, factory) {
  Array.from({ length: storage.length }, (_, index) => storage.key(index)).forEach((key) => key !== ASKED && storage.removeItem(key));
  if (factory) await Promise.all(DATABASES.map((name) => remove(name, factory)));
}

async function restore(asked, storage, factory, copies) {
  const copy = (await copies()).find((one) => one.at === asked.restore);
  if (!copy) {
    storage.removeItem(ASKED);
    return false;
  }
  // Written down with the word, so that switching the TV off half way loses neither.
  const kept = asked.kept || [...KEPT, ...SIGN_IN].map((key) => [key, storage.getItem(key)]).filter(([, value]) => value !== null);
  storage.setItem(ASKED, JSON.stringify({ ...asked, kept }));
  await empty(storage, factory);
  await putBack(copy, KEPT, storage, factory);
  kept.forEach(([key, value]) => storage.setItem(key, value));
  storage.removeItem(ASKED);
  return true;
}

/** True when the TV was emptied; the app has to start again then. */
export async function clearTvIfAsked(storage = globalThis.localStorage, factory = globalThis.indexedDB, copy = saveSafetyCopy, copies = keptCopies) {
  let asked;
  try {
    asked = JSON.parse(storage.getItem(ASKED) || "null");
  } catch (_) {
    asked = null;
  }
  if (!asked) return false;
  if (asked.restore) return restore(asked, storage, factory, copies);
  if (asked.copyFor) await copy(asked.copyFor, storage).catch(() => false);
  const kept = KEPT.map((key) => [key, storage.getItem(key)]).filter(([, value]) => value !== null);
  await empty(storage, factory);
  kept.forEach(([key, value]) => storage.setItem(key, value));
  if (asked.session) {
    storage.setItem("access_token", asked.session.accessToken);
    storage.setItem("refresh_token", asked.session.refreshToken);
  }
  storage.removeItem(ASKED);
  return true;
}
