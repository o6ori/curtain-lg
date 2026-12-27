/**
 * Curtain's Android code (shared/) inside the TV app: rows, picks, sports, scores, AllDebrid and which source plays.
 * It is large, so it is only read when first needed, and it is told whatever the page's own stores hold.
 */
import { I18n } from "../../i18n/index.js";
import { DebridSettingsStore } from "../../data/local/debridSettingsStore.js";
import { PlayerSettingsStore } from "../../data/local/playerSettingsStore.js";
import { SavedLibraryStore } from "../../data/local/savedLibraryStore.js";
import { TMDB_KEY, TmdbKeyStore } from "../../data/local/tmdbKeyStore.js";
import { TRACKER_APPS, TrackerAppStore } from "../../data/local/trackerAppStore.js";
import { WatchProgressStore } from "../../data/local/watchProgressStore.js";
import { WatchedItemsStore } from "../../data/local/watchedItemsStore.js";
import { addonRepository } from "../../data/repository/addonRepository.js";
import { ProfileManager } from "../profile/profileManager.js";
import { LocalStore } from "../storage/localStore.js";
import { useStreamRules } from "../streams/streamRanker.js";
import { sharedAsk } from "./sharedAsk.js";
import { manifestOf, progressOf, savedOf, streamOf, watchedOf } from "./sharedShapes.js";
import { openSharedShelf } from "./sharedShelf.js";
import { readTvFacts } from "./tvFacts.js";

const FOLDER = "assets/curtain/";
const TELL_AFTER_MS = 300;

let starting = null;
let writeDown = async () => {};

function loadScript(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${FOLDER}${name}.js`;
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error(`${name}.js did not load`));
    };
    document.head.appendChild(script);
  });
}

/** Many changes in a row are told once. */
function soon(tell) {
  let timer = null;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(tell, TELL_AFTER_MS);
  };
}

const profileId = () => ProfileManager.getActiveProfileId() || "1";

export function playerSettingsOf(settings) {
  return {
    mode: settings.streamAutoPlayMode,
    source: settings.streamAutoPlaySource === "ENABLED_PLUGINS_ONLY" ? "ALL_SOURCES" : settings.streamAutoPlaySource,
    addons: settings.streamAutoPlaySelectedAddons || [],
    regex: settings.streamAutoPlayRegex || "",
    seconds: Number(settings.streamAutoPlayTimeoutSeconds) || 0
  };
}

/** A profile that is gone leaves no PIN and no limit for the next one in its place. */
function tellProfiles(core) {
  const list = LocalStore.get("profiles", null);
  if (!Array.isArray(list) || !list.length) return;
  const here = list.map(({ id, name }) => ({ id: Number(id), name: String(name || "") }));
  core.setProfiles(here);
  for (let id = 2; id <= ProfileManager.MAX_PROFILES; id += 1) if (!here.some((one) => one.id === id)) core.forgetProfile(id);
}

function feed(core) {
  const rules = () => useStreamRules((streams, title, question) => core.sourcesNow(streams.map(streamOf), title, question));
  const addons = async () => {
    const list = await addonRepository.getInstalledAddons({ includeDisabled: true });
    core.setAddons(list.map((addon) => ({ url: addon.baseUrl, manifest: manifestOf(addon), enabled: addonRepository.isAddonEnabled(addon.baseUrl) })));
  };
  const parts = {
    profiles: () => tellProfiles(core),
    installedAddonUrls: addons,
    installedAddonEnabledStates: addons,
    installedAddonDisplayNames: addons,
    watchProgressItems: () => core.setProgress(WatchProgressStore.listForProfile(profileId()).map(progressOf)),
    watchedItems: () => core.setWatched(WatchedItemsStore.listForProfile(profileId()).map(watchedOf)),
    savedLibraryItems: () => core.setLibrary(SavedLibraryStore.listForProfile(profileId()).map(savedOf)),
    [TMDB_KEY]: () => {
      if (TmdbKeyStore.get()) core.saveTmdbKey(TmdbKeyStore.get());
    },
    [TRACKER_APPS]: () => core.setSimklId(TrackerAppStore.simkl()),
    playerSettings: () => {
      core.setPlayer(playerSettingsOf(PlayerSettingsStore.get()));
      void core.style().then(rules);
    }
  };
  const tellAll = () => new Set(Object.values(parts)).forEach((tell) => void tell());
  tellAll();
  Object.entries(parts).forEach(([key, tell]) => LocalStore.watch(key, key === "profiles" ? tell : soon(tell)));
  let key = null;
  const debrid = () => {
    const typed = DebridSettingsStore.get().allDebridApiKey || "";
    if (typed !== key) void core.saveAllDebridKey((key = typed));
  };
  debrid();
  DebridSettingsStore.subscribe(debrid);
  void readTvFacts().then((facts) => {
    core.setTv(facts);
    rules();
  });
  addonRepository.onManifestCacheChanged(soon(addons));
  const tellRest = soon(() => {
    tellAll();
    debrid();
  });
  // At once: the next thing asked is what this profile may see.
  LocalStore.watch("activeProfileId", () => {
    core.profile(Number(profileId()) || 1);
    tellRest();
  });
}

async function start() {
  const language = I18n.getLocale();
  const [shelf] = await Promise.all([
    openSharedShelf(),
    loadScript("core"),
    loadScript("data"),
    /^en\b/.test(language) ? null : loadScript("texts")
  ]);
  const { texts, assets, pictures } = globalThis.CurtainData;
  const core = new globalThis.CurtainShared.CurtainCore({
    saved: shelf.saved,
    texts: { ...globalThis.CurtainTexts, ...texts },
    assets,
    pictures,
    language,
    profile: Number(profileId()) || 1,
    changed: shelf.changed,
    ask: sharedAsk,
    // Only the tests on a computer set this: a relay of their own instead of the public ones.
    relays: globalThis.__CURTAIN_TEST_RELAYS__
  });
  writeDown = shelf.flush;
  delete globalThis.CurtainData;
  delete globalThis.CurtainTexts;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void shelf.flush();
  });
  globalThis.addEventListener("pagehide", () => void shelf.flush());
  document.addEventListener("keydown", () => core.keyPressed(), true);
  feed(core);
  return core;
}

export const SharedCore = {
  /** The running shared code. Rejects on an engine that is too old for it; the next call tries again. */
  ready() {
    if (!starting) {
      starting = start().catch((error) => {
        starting = null;
        console.error("The shared code did not start", error);
        throw error;
      });
    }
    return starting;
  },

  /** Once everything the shared code keeps is written down. */
  saved: () => writeDown()
};
