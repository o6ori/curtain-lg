/**
 * PINs, age limits and the kids lock. The rules are the Fire TV app's and run in the shared code; everything is kept on
 * this TV and never sent. What is needed before the shared code has started is remembered next to the profiles.
 */
import { SharedCore } from "../shared/sharedCore.js";
import { LocalStore } from "../storage/localStore.js";
import { ProfileManager } from "./profileManager.js";

const KEY = "profileGuards";
const MOST_FOUND = 40;

const notes = () => LocalStore.get(KEY, null) || {};
const active = () => String(ProfileManager.getActiveProfileId() || "1");
const noteOf = (id) => notes()[String(id)] || {};

async function note(core) {
  const pins = await core.pins();
  const next = {};
  await Promise.all(
    Object.keys(pins).map(async (id) => {
      const [{ toOpen, atStart }, { now }] = await Promise.all([core.pinAsk(Number(id)), core.limit(Number(id))]);
      if (pins[id] || now) next[id] = { pin: pins[id], toOpen, atStart, limit: now || null };
    })
  );
  if (JSON.stringify(next) !== JSON.stringify(notes())) LocalStore.set(KEY, next);
}

/** Runs [act] with the shared code and remembers what came of it. */
async function change(act) {
  const core = await SharedCore.ready();
  const answer = await act(core);
  await note(core);
  return answer;
}

/** The titles of [items] the profile in use may see. Without the shared code a kids profile sees none. */
async function fitting(items, finding, most = Infinity) {
  const { limit } = noteOf(active());
  if (!limit || (limit !== "kids" && !finding) || !items.length) return items;
  const asked = items.slice(0, most);
  const core = await SharedCore.ready().catch(() => null);
  if (!core) return [];
  const kept = await core.fitting(asked.map((item, at) => ({ at, id: item.id, type: item.apiType || item.type })), finding).catch(() => []);
  return kept ? kept.map(({ at }) => asked[at]) : items;
}

export const ProfileGuard = {
  start: () => change(() => null).catch(() => null),
  watch: (tell) => LocalStore.watch(KEY, tell),

  hasPin: (id) => noteOf(id).pin === true,
  pins: () => Object.fromEntries(Object.entries(notes()).map(([id, { pin }]) => [id, pin === true])),
  asksToOpen: (id) => noteOf(id).toOpen === true,
  asksAtStart: (id) => noteOf(id).atStart === true,

  setPin: (id, pin, currentPin) => change((core) => core.setPin(Number(id), pin, currentPin || null)),
  clearPin: (id, currentPin) => change((core) => core.clearPin(Number(id), currentPin || null)),
  /** { unlocked, retryAfterSeconds } */
  checkPin: async (id, pin) => (await SharedCore.ready()).checkPin(Number(id), pin),
  forgetProfile: (id) => change((core) => core.forgetProfile(Number(id))),
  forgetPin: (id) => change((core) => core.forgetPin(Number(id))),

  pinAsk: async (id) => (await SharedCore.ready()).pinAsk(Number(id)),
  setPinAsk: (id, ask) => change((core) => core.setPinAsk(Number(id), ask)),

  limit: async (id) => (await SharedCore.ready()).limit(Number(id)),
  setLimit: (id, code) => change((core) => core.setLimit(Number(id), code)),

  // If it can't be found out, the PIN of the main profile is asked where there is one.
  mainPinToAdd: () => SharedCore.ready().then((core) => core.mainPinToAdd()).catch(() => ProfileGuard.hasPin("1")),
  mainPinToRemove: (id) => SharedCore.ready().then((core) => core.mainPinToRemove(Number(id))).catch(() => ProfileGuard.hasPin("1")),

  /** Whether the profile in use has an age limit at all. */
  limited: () => Boolean(noteOf(active()).limit),
  isKids: () => noteOf(active()).limit === "kids",

  fitting,

  /** A page of a catalog as the profile in use may see it. [finding] is for pages where somebody looks for something, [typed] for a search. */
  async fitPage(answer, finding = false, typed = false) {
    const items = answer?.data?.items;
    if (!items?.length || !ProfileGuard.limited()) return answer;
    const kept = await fitting(items, finding || typed, typed ? MOST_FOUND : Infinity);
    return kept === items ? answer : { ...answer, data: { ...answer.data, items: kept } };
  }
};
