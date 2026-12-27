/**
 * While it is on, watching leaves nothing behind: no place to resume, no watched mark, no search, no link, nothing for a
 * tracker (PrivateViewing.kt). It is each profile's own and stays on until it is turned off, also over a restart. What
 * the viewer does by hand, such as marking a title as watched, still counts.
 */
import { ProfileManager } from "../profile/profileManager.js";
import { LocalStore } from "../storage/localStore.js";

const KEY = "privateViewing";
const here = () => String(ProfileManager.getActiveProfileId() || "1");
const profiles = () => {
  const kept = LocalStore.get(KEY, null);
  return Array.isArray(kept) ? kept.map(String) : [];
};

export const PrivateViewing = {
  now: () => profiles().includes(here()),
  watch: (tell) => LocalStore.watch(KEY, tell),
  set(on) {
    const others = profiles().filter((id) => id !== here());
    LocalStore.set(KEY, on ? [...others, here()] : others);
  }
};
