/**
 * What the phone page can do on this TV, as PhoneSetupViewModel.kt does it. It is told names and yes or no, never a key
 * and never an address: addon addresses often hold a key.
 */
import { DEBRID_AUTH_METHODS, DebridProviders } from "../../../core/debrid/debridProviders.js";
import { signInToLinkSnappy } from "../../../core/debrid/linkSnappySignIn.js";
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { ContentWarnings } from "../../../core/warnings/contentWarnings.js";
import { DebridApi } from "../../../data/remote/api/debridApi.js";
import { DebridSettingsStore } from "../../../data/local/debridSettingsStore.js";
import { MdbListSettingsStore } from "../../../data/local/mdbListSettingsStore.js";
import { TmdbKeyStore } from "../../../data/local/tmdbKeyStore.js";
import { TrackerAppStore } from "../../../data/local/trackerAppStore.js";
import { AniListService } from "../../../data/repository/aniListService.js";
import { readTrackerIds } from "../../../config.js";
import { addonList, changeAddon } from "../../../data/repository/addonList.js";
import { addonRepository } from "../../../data/repository/addonRepository.js";

export const SECTIONS = ["services", "links", "sports", "games", "tmdb", "scores", "warnings", "ai", "trackers", "anilist"];

/** Shorter than any debrid key. */
const SHORTEST_KEY = 12;
const VIDEO_KNOWN_AFTER_MS = 8000;

/** Whether the TV itself can open [url] as a video. Links of debrid services often have no telling ending. */
function opensAsVideo(url) {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const done = (is) => () => {
      clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      resolve(is);
    };
    const timer = setTimeout(done(false), VIDEO_KNOWN_AFTER_MS);
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = done(true);
    video.onerror = done(false);
    video.src = url;
  });
}

async function answers(url, headers = {}) {
  const response = await fetch(url, { headers }).catch(() => null);
  if (!response || response.status >= 500 || response.status === 429) return "UNREACHABLE";
  return response.ok ? "SAVED" : "REFUSED";
}

/**
 * [tell] is given the news for the TV to show: { word, name }. [askAddon] puts the question about an addon on the TV and
 * gives a promise of the answer. [play] plays a video.
 */
export function createPhoneSetup({ tell, askAddon, play, forgottenPinOf = null }) {
  let question = "NOT_ADDED";

  // Whoever can paste a debrid key of the main profile may take a PIN away. Settings show only the end of a key, so a
  // child in front of the TV can't.
  const pin = async ({ value }) => {
    const settings = DebridSettingsStore.getForProfile("1");
    const known = DebridProviders.all().some(({ id }) => {
      const key = String(DebridProviders.apiKeyFor(settings, id) || "").trim();
      return key.length >= SHORTEST_KEY && key === value;
    });
    if (!known) return "REFUSED";
    await ProfileGuard.forgetPin(forgottenPinOf);
    tell({ word: "pin" });
    return "PIN_REMOVED";
  };

  const save = forgottenPinOf ? { pin } : {
    async key({ value, service, user }) {
      const provider = DebridProviders.visible().find((one) => one.id === service);
      if (!provider) return "WRONG_SHAPE";
      if (provider.authMethod === DEBRID_AUTH_METHODS.PASSWORD) {
        const answer = await signInToLinkSnappy(user, value);
        if (answer === "SAVED") tell({ word: "service", name: provider.displayName });
        return answer;
      }
      const found = await DebridApi.checkKey(provider.id, value);
      if (found === "refused") return "REFUSED";
      if (found === "unreachable") return "UNREACHABLE";
      DebridSettingsStore.setProviderApiKey(provider.id, value);
      DebridSettingsStore.set({ enabled: true });
      tell({ word: found === "free" ? "free" : "service", name: provider.displayName });
      return found === "free" ? "SAVED_NO_PAID_PLAN" : "SAVED";
    },

    async sports({ value }) {
      const answer = await (await SharedCore.ready()).addSportsLink(value);
      if (answer === "SAVED") tell({ word: "sports" });
      return answer;
    },

    async games({ value }) {
      const answer = await (await SharedCore.ready()).saveScoresKey(value);
      if (answer === "SAVED") tell({ word: "games" });
      return answer;
    },

    async tmdb({ value }) {
      if (!TmdbKeyStore.looksRight(value)) return "WRONG_SHAPE";
      const answer = await answers(`https://api.themoviedb.org/3/configuration?api_key=${encodeURIComponent(value)}`);
      if (answer !== "SAVED") return answer;
      TmdbKeyStore.save(value);
      tell({ word: "tmdb", restart: true });
      return answer;
    },

    async scores({ value }) {
      const answer = await answers(`https://api.mdblist.com/user?apikey=${encodeURIComponent(value)}`);
      if (answer !== "SAVED") return answer;
      MdbListSettingsStore.set({ apiKey: value, enabled: true });
      tell({ word: "scores" });
      return answer;
    },

    async warnings({ value }) {
      const answer = await ContentWarnings.saveKey(value);
      if (answer === "SAVED") tell({ word: "warnings" });
      return answer;
    },

    async ai({ value, service }) {
      const core = await SharedCore.ready();
      const answer = await core.saveAiKey(service, value);
      if (answer === "SAVED") tell({ word: "ai", name: (await core.aiNow()).services.find((one) => one.id === service)?.name });
      return answer;
    },

    async trakt({ value }) {
      if (!TrackerAppStore.looksRight(value)) return "WRONG_SHAPE";
      const answer = await answers("https://api.trakt.tv/genres/movies", { "trakt-api-key": value, "trakt-api-version": "2" });
      if (answer !== "SAVED") return answer;
      TrackerAppStore.save("trakt", value);
      readTrackerIds();
      tell({ word: "tracker", name: "Trakt" });
      return answer;
    },

    async simkl({ value }) {
      if (!TrackerAppStore.looksRight(value)) return "WRONG_SHAPE";
      const response = await fetch(`https://api.simkl.com/oauth/pin?client_id=${encodeURIComponent(value)}&app-name=curtain&app-version=1`).catch(() => null);
      if (!response || response.status >= 500 || response.status === 429) return "UNREACHABLE";
      const body = response.ok ? await response.json().catch(() => null) : null;
      if (body?.result !== "OK") return "REFUSED";
      TrackerAppStore.save("simkl", value);
      readTrackerIds();
      tell({ word: "tracker", name: "Simkl" });
      return "SAVED";
    },

    async anilist({ value }) {
      const answer = await AniListService.signIn(value);
      if (answer === "SAVED") tell({ word: "service", name: "AniList" });
      return answer;
    },

    async link({ value }) {
      const link = await (await SharedCore.ready()).link(value);
      if (link.problem) return link.problem === "TORRENT" ? "TORRENT" : "NOT_A_LINK";
      if (link.video) return play(link.video, link.title), "PLAYING";
      const found = await addonRepository.fetchAddon(link.addon, { force: true });
      if (found.status !== "success") {
        if (!link.direct || !(await opensAsVideo(link.direct))) return "NOT_AN_ADDON";
        return play(link.direct, link.title), "PLAYING";
      }
      const name = found.data.displayName || found.data.name;
      question = "ASK_ON_TV";
      void askAddon({ name, from: new URL(link.addon).host }).then(async (yes) => {
        if (yes) {
          await addonRepository.addAddon(link.addon);
          tell({ word: "addon", name });
        }
        question = yes ? "ADDED" : "NOT_ADDED";
      });
      return "ASK_ON_TV";
    }
  };

  const state = async () => {
    if (forgottenPinOf) return { services: [], lists: {}, saved: [] };
    const debrid = DebridSettingsStore.get();
    const addons = await addonRepository.getInstalledAddons();
    const core = await SharedCore.ready();
    const sports = await core.sportsNow();
    const { services: ai } = await core.aiNow();
    return {
      services: DebridProviders.visible().map(({ id, displayName, authMethod }) => ({
        id,
        byPassword: authMethod === DEBRID_AUTH_METHODS.PASSWORD,
        name: displayName,
        connected: Boolean(DebridProviders.apiKeyFor(debrid, id))
      })),
      ai: ai.map(({ id, name, hasKey }) => ({ id, name, connected: hasKey })),
      lists: { addons: addons.map((addon) => addon.displayName || addon.name), "sports-links": [...sports.links] },
      saved: [TmdbKeyStore.get() && "tmdb", sports.hasKey && "games", MdbListSettingsStore.get().apiKey && "scores", ContentWarnings.hasKey() && "warnings", TrackerAppStore.trakt() && "trakt", TrackerAppStore.simkl() && "simkl", AniListService.isAuthenticated() && "anilist"].filter(Boolean)
    };
  };

  return async ({ method, path, body }) => {
    const name = path.replace(/^\/api\//, "");
    if (method === "GET" && name === "state") return { json: await state() };
    if (method === "GET" && name === "addons" && !forgottenPinOf) return { json: { addons: (await addonList()).map(({ name, on }) => ({ name, on })) } };
    if (method === "POST" && name === "addons" && !forgottenPinOf) {
      // The phone knows a place and a name, never an address. The name says whether the list is still the one it shows.
      const one = (await addonList())[body?.at];
      return { json: { done: Boolean(one && one.name === body.name && (await changeAddon(one.url, body.change))) } };
    }
    if (method === "GET" && name === "addon") return { json: { answer: question } };
    // A password may begin or end with a space.
    const value = name === "key" && body?.user ? String(body?.value || "") : String(body?.value || "").trim();
    if (method !== "POST" || !Object.prototype.hasOwnProperty.call(save, name)) return { status: 404, json: {} };
    if (!value) return { status: 400, json: {} };
    return { json: { answer: await save[name]({ value, service: String(body.service || ""), user: String(body.user || "").trim() }) } };
  };
}
