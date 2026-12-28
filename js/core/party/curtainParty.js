/**
 * Watching together (the Fire TV app's PartyRuntime). The party itself runs in the shared code, the same as on Fire TV,
 * so both kinds of TV can be in one. Nothing is started, and no relay is asked, before somebody starts or joins, or has a
 * friend who may send an invite.
 */
import { PrivateViewing } from "../privacy/privateViewing.js";
import { ProfileManager } from "../profile/profileManager.js";
import { SharedCore } from "../shared/sharedCore.js";
import { LocalStore } from "../storage/localStore.js";

const NONE = Object.freeze({ active: false, members: [], media: null });
const ALONE = Object.freeze({ any: false, friends: [], invited: [], invite: null, request: null, added: null, mayAdd: true });
/** Whether a profile on this TV has friends, so the TV listens for their invites after a start. */
const HAS_FRIENDS = "partyHasFriends";
const listeners = new Set();
let core = null;
let opening = null;
let state = NONE;
let friends = ALONE;
const tellAll = () => listeners.forEach((tell) => tell(state));
let openTitle = () => {};
/** Which files are what the party watches, as far as the shared code has said so. */
let matches = { of: null, known: new Map() };
let toMatch = null;
let matched = 0;

function askMatch(key, file) {
  if (toMatch) {
    toMatch.set(key, file);
    return;
  }
  toMatch = new Map([[key, file]]);
  void Promise.resolve()
    .then(() => {
      const [{ known }, asked] = [matches, [...toMatch]];
      toMatch = null;
      return core.partyMatches(asked.map(([, one]) => one)).then((words) => asked.forEach(([one], at) => known.set(one, words[at] || "UNKNOWN")));
    })
    .then(() => {
      matched += 1;
      tellAll();
    })
    .catch(() => {});
}

function look() {
  const id = String(ProfileManager.getActiveProfileId() || "1");
  const mine = (LocalStore.get("profiles", null) || []).find((profile) => String(profile.id) === id);
  core.partyAs({ name: String(mine?.name || "").slice(0, 24), colour: mine?.avatarColorHex || null, avatar: mine?.avatarUrl || null, leavesNothing: PrivateViewing.now() });
}

function open() {
  opening ||= SharedCore.ready().then(
    (ready) => {
      core = ready;
      look();
      ["profiles", "activeProfileId"].forEach((key) => LocalStore.watch(key, look));
      PrivateViewing.watch(look);
      core.onPartyFriends((next) => {
        friends = next;
        if (Boolean(LocalStore.get(HAS_FRIENDS, false)) !== next.any) LocalStore.set(HAS_FRIENDS, next.any);
        tellAll();
      });
      const seen = () => core.partyVisible(!document.hidden);
      document.addEventListener("visibilitychange", seen);
      seen();
      core.onParty((next) => {
        state = next;
        tellAll();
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

  /** { friends, invited, invite, request, added, mayAdd } of the profile in use; see PartyFriendly.kt. */
  friends: () => friends,
  openForFriends: () => open(),
  hasFriends: () => LocalStore.get(HAS_FRIENDS, false) === true,
  addFriend: (memberId) => core?.addPartyFriend(memberId),
  answerRequest: (accept) => core?.answerFriendRequest(accept),
  addedSeen: () => core?.friendNoticeSeen(),
  removeFriend: (key) => core?.removePartyFriend(key),
  invite: (key) => open().then(() => core.inviteToParty(key)),
  cancelInvite: (key) => core?.cancelPartyInvite(key),
  /** The profile to open first; the party is joined as soon as it is. */
  joinInvite: () => core.joinPartyInvite(),
  dismissInvite: () => core?.dismissPartyInvite(),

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
  /** "SAME_FILE", "LIKELY_SAME", "DIFFERENT" or "UNKNOWN", also until it is found out; then who listens is told, and [matched] is another. */
  match(stream) {
    if (!state.active || !core) return "UNKNOWN";
    const of = JSON.stringify([state.code, state.media?.file]);
    if (matches.of !== of) matches = { of, known: new Map() };
    const file = fileOf(stream);
    const key = JSON.stringify(file);
    if (!matches.known.has(key)) {
      matches.known.set(key, null);
      askMatch(key, file);
    }
    return matches.known.get(key) || "UNKNOWN";
  },
  matched: () => matched
};
