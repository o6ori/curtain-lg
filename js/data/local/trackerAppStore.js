/**
 * The ids Trakt and Simkl know this app by, typed on the phone page (TrackerApps.kt). None are built in; without one,
 * that service cannot be signed in to and says so. Read once when the app starts, so a new one needs a restart.
 */
import { LocalStore } from "../../core/storage/localStore.js";

export const TRACKER_APPS = "curtainTrackerApps";
const read = () => LocalStore.get(TRACKER_APPS, null) || {};

export const TrackerAppStore = {
  trakt: () => String(read().trakt || ""),
  simkl: () => String(read().simkl || ""),
  // They go into headers and addresses, and both services use letters and digits only.
  looksRight: (typed) => /^[\w-]{16,128}$/.test(String(typed || "").trim()),
  save(service, id) {
    LocalStore.set(TRACKER_APPS, { ...read(), [service]: String(id).trim() });
  }
};
