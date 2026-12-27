/**
 * The first rows of Home as they were last time. The app starts with them and puts the real ones in their place as they
 * come. Kept per profile and age limit, on this TV alone.
 */
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { LocalStore } from "../../../core/storage/localStore.js";
import { I18n } from "../../../i18n/index.js";

const ROWS = 5;
const TITLES = 14;
/** Home stands still for this long before it is written down. */
const SAVE_AFTER_MS = 4000;
const FORMAT = 1;

const active = () => String(ProfileManager.getActiveProfileId() || "1");
const keyOf = (id) => `nuvio.homeRows.${id}`;
/** Another language or age limit, and what was kept is not what would be shown. */
const kindOf = (id) => JSON.stringify([FORMAT, I18n.getLocale(), LocalStore.get("profileGuards", null)?.[id]?.limit || null]);

/** A tile holds its whole collection, and every tile of it does; what it says and opens takes less. */
const light = (item) =>
  item.type === "folder"
    ? { ...item, collection: { id: item.collection.id, title: item.collection.title }, folder: { id: item.folder.id, title: item.folder.title } }
    : item;

let read = null;
let saving = null;
let written = "";

export const HomeSnapshot = {
  /** The rows kept for the profile in use, or none. */
  rows() {
    const id = active();
    const kind = kindOf(id);
    if (read?.id !== id || read.kind !== kind) {
      const kept = LocalStore.get(keyOf(id), null);
      read = { id, kind, rows: kept?.kind === kind && Array.isArray(kept.rows) ? kept.rows : [] };
    }
    return read.rows;
  },

  /** [rows] is asked for what Home shows once it has stood still; [saved] is told the first rows, and whether they are others than before. */
  saveSoon(rows, saved) {
    clearTimeout(saving);
    saving = setTimeout(() => {
      const now = rows();
      if (!now?.some((row) => row.items.length)) return;
      const id = active();
      const kept = {
        kind: kindOf(id),
        rows: now.slice(0, ROWS).map(({ key, title, ranked, items }) => ({ key, title, ranked, hasMore: false, items: items.slice(0, TITLES).map(light) }))
      };
      const text = JSON.stringify([id, kept]);
      const changed = text !== written;
      written = text;
      if (changed) LocalStore.set(keyOf(id), kept);
      saved?.(kept.rows, changed);
    }, SAVE_AFTER_MS);
  },

  forget(id) {
    LocalStore.remove(keyOf(id));
  }
};
