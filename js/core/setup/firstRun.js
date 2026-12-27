/** Whether setting up is over: something can play, or whoever holds the remote chose to finish it later. */
import { LocalStore } from "../storage/localStore.js";
import { DebridProviders } from "../debrid/debridProviders.js";
import { DebridSettingsStore } from "../../data/local/debridSettingsStore.js";
import { addonRepository } from "../../data/repository/addonRepository.js";
import { WatchProgressStore } from "../../data/local/watchProgressStore.js";

const KEY = "curtainFirstRun";

/** An addon that lists films is not enough: something has to offer streams. */
const offersStreams = (addon) => (addon.resources || []).some((resource) => String(resource?.name || resource).toLowerCase() === "stream");

export const FirstRun = {
  async facts() {
    const addons = await addonRepository.getInstalledAddons().catch(() => []);
    const debrid = DebridSettingsStore.get();
    return {
      service: DebridProviders.visible().some(({ id }) => DebridProviders.apiKeyFor(debrid, id)),
      addon: addons.some(offersStreams)
    };
  },

  /** Without asking anybody: a TV that was used before, or that said later, starts on Home. */
  isDue: () => !LocalStore.get(KEY, null) && !WatchProgressStore.listAll().length,

  leave() {
    LocalStore.set(KEY, "over");
  }
};
