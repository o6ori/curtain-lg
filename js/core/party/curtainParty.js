/**
 * Watching together (the Fire TV app's PartyRuntime). The party itself runs in the shared code, the same as on Fire TV,
 * so both kinds of TV can be in one. Nothing is started, and no relay is asked, before somebody starts or joins.
 */
import { ProfileManager } from "../profile/profileManager.js";
import { SharedCore } from "../shared/sharedCore.js";
import { LocalStore } from "../storage/localStore.js";

const NONE = Object.freeze({ active: false, members: [], media: null });
const listeners = new Set();
let core = null;
let opening = null;
let state = NONE;
let openTitle = () => {};

function look() {
  const id = String(ProfileManager.getActiveProfileId() || "1");
  const mine = (LocalStore.get("profiles", null) || []).find((profile) => String(profile.id) === id);
  core.partyAs({ name: String(mine?.name || "").slice(0, 24), colour: mine?.avatarColorHex || null });
}

function open() {
  opening ||= SharedCore.ready().then(
    (ready) => {
      core = ready;
      look();
      ["profiles", "activeProfileId"].forEach((key) => LocalStore.watch(key, look));
      core.onParty((next) => {
        state = next;
        listeners.forEach((tell) => tell(state));
      });
      core.onPartyTitle((media) => openTitle(media));
    },
    (problem) => {
      opening = null;
      throw problem;
    }
  );
  return opening;
}

const optional = (value) => (value === null || value === undefined || value === "" || !Number.isInteger(Number(value)) ? null : Number(value));

/** What tells one file from another, from a source as the page holds it. */
export function fileOf(stream) {
  const raw = stream?.raw || {};
  const hints = { ...(raw.behaviorHints || {}), ...(stream?.behaviorHints || {}) };
  const resolve = stream?.clientResolve || raw.clientResolve || {};
  return {
    infoHash: String(stream?.infoHash || raw.infoHash || resolve.infoHash || "").trim() || null,
    fileIdx: optional(stream?.fileIdx) ?? optional(raw.fileIdx) ?? optional(resolve.fileIdx),
    filename: hints.filename || resolve.filename || null,
    size: Number(hints.videoSize) > 0 ? Number(hints.videoSize) : null,
    videoHash: hints.videoHash || null
  };
}

export const CurtainParty = {
  now: () => state,
  isActive: () => state.active,
  /** Calls [tell] with every change; gives back a way to stop. */
  subscribe(tell) {
    listeners.add(tell);
    return () => listeners.delete(tell);
  },
  /** [act] opens the title the party is watching. */
  onTitle(act) {
    openTitle = act;
  },

  start: () => open().then(() => core.startParty()),
  /** False when it can't be a code. */
  join: (code) => open().then(() => core.joinParty(code)),
  leave: () => core?.leaveParty(),
  end: () => core?.endParty(),
  endSeen: () => core?.partyEndSeen(),
  openTitle: () => core?.openPartyTitle(),
  guestsControl: (allowed) => core?.partyGuestsControl(allowed),
  shareLink: (shared) => core?.partySharesLink(shared),
  startTogether: () => core?.partyStartTogether(),
  goOn: () => core?.partyGoOn(),

  /** The player that is open and what it plays. It is remembered by the party when one starts later. */
  attach: (player, media) => open().then(() => core.partyPlayer(player, media)),
  detach: () => core?.partyPlayerGone(),
  noteSeek: () => state.active && core?.partySeeks(),

  /** What the party watches, for a guest who is choosing a source for that very title. */
  titleFor({ videoId, season, episode }) {
    const { active, host, media } = state;
    if (!active || host || !media) return null;
    const same = String(media.videoId || media.contentId) === String(videoId) && media.season === optional(season) && media.episode === optional(episode);
    return same ? media : null;
  },
  /** "SAME_FILE", "LIKELY_SAME", "DIFFERENT" or "UNKNOWN". */
  match: (stream) => (state.active && core ? core.partyMatches([fileOf(stream)])[0] : "UNKNOWN") || "UNKNOWN"
};
