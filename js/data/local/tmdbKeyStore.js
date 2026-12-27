/** The key for TMDB that is typed on this TV. It stays here: it is not part of any export or report. */
import { LocalStore } from "../../core/storage/localStore.js";

export const TMDB_KEY = "curtainTmdbKey";
const clean = (typed) => String(typed || "").replace(/\s/g, "").toLowerCase();

export const TmdbKeyStore = {
  get: () => clean(LocalStore.get(TMDB_KEY, "")),
  looksRight: (typed) => /^[0-9a-f]{32}$/.test(clean(typed)),
  /** Most of the app reads the key once when it starts, so a new one needs a restart. */
  save(typed) {
    LocalStore.set(TMDB_KEY, clean(typed));
  }
};
