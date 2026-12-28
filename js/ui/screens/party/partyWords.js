/** How a party stands, in words; the same lines as the Fire TV app's PartyControls.kt. */
import { I18n } from "../../../i18n/index.js";

const t = (key, params) => I18n.t(key, params || {});
const DRIFT_SHOWN_FROM_MS = 500;
const seconds = (ms) => (Math.abs(ms) / 1000).toFixed(1);

export function holdLine(hold) {
  if (hold.reason === "LOADING") return t("party_hold_lining_up");
  if (hold.self) return t("party_hold_waiting_self", [hold.seconds]);
  return hold.name ? t("party_hold_waiting_for", [hold.name, hold.seconds]) : t("party_hold_waiting", [hold.seconds]);
}

export function statusLine(party) {
  if (party.problem === "DEVICE_CLOCK_REJECTED") return t("party_problem_clock");
  if (party.problem === "NO_RELAY_REACHABLE") return t("party_problem_unreachable");
  if (party.status === "CONNECTING") return t("party_connecting");
  if (party.status === "RECONNECTING") return t("party_reconnecting");
  if (party.hold) return holdLine(party.hold);
  if (!party.host && !party.hostPresent) return t("party_waiting_for_host");
  if (!party.host && !party.playingPartyTitle) return t("party_open_title");
  if (party.selfPaused) return t("party_self_paused");
  if (party.catchingUp) return t("party_catching_up");
  if (!party.host && Math.abs(party.driftMs || 0) >= DRIFT_SHOWN_FROM_MS) return t(party.driftMs > 0 ? "party_behind" : "party_ahead", [seconds(party.driftMs)]);
  return t("party_in_sync");
}

export const lengthLine = (difference) => t(difference > 0 ? "party_copy_longer" : "party_copy_shorter", [seconds(difference)]);

export function hostLine(party) {
  if (party.host) return t("party_host_you");
  const host = party.members.find((member) => member.host && !member.self)?.name;
  return host ? t("party_host_other", [host]) : t("party_host_changed");
}

export function roomLine(party) {
  const count = party.members.length;
  if (party.host) return t("party_page_hosting", [count]);
  const host = party.members.find((member) => member.host && !member.self)?.name;
  return host ? t("party_page_guest", [host, count]) : t("party_page_guest_unknown", [count]);
}

export function mediaLine(media) {
  const title = [media.title, media.season != null && media.episode != null ? `S${media.season} E${media.episode}` : "", media.season != null ? media.episodeTitle : ""];
  return t("party_now_watching", [title.filter(Boolean).join(" · ")]);
}

const role = ({ self, host }) => (self && host ? t("party_member_role_you_host") : self ? t("party_member_role_you") : host ? t("party_member_role_host") : "");

function make(className, text) {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Somebody's picture, or the first letter of the name on the profile's colour. */
export function partyFace({ name, colour, avatar }) {
  const face = make("pa-face", String(name || t("party_member_unnamed")).charAt(0).toUpperCase());
  if (/^#[0-9a-f]{6}$/i.test(colour || "")) face.style.background = colour;
  if (avatar) {
    const picture = document.createElement("img");
    picture.alt = "";
    picture.onerror = () => picture.remove();
    picture.src = avatar;
    face.append(picture);
  }
  return face;
}

/** Who is in the party. */
export function memberList(party) {
  const list = make("pa-members");
  list.append(
    make("su-body", t("party_in_the_party")),
    ...party.members.map((member) => {
      const name = member.name || t("party_member_unnamed");
      const row = make("pa-member");
      const words = make("pa-name", name);
      if (role(member)) words.append(make("pa-role", role(member)));
      row.append(partyFace(member), words, make(`pa-status is-${member.status.toLowerCase()}`, t(`party_member_${member.status.toLowerCase()}`)));
      return row;
    })
  );
  return list;
}

export function lastTogether({ lastTogetherAt, lastTitle }) {
  const date = new Date(lastTogetherAt);
  const year = date.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" };
  const day = new Intl.DateTimeFormat(I18n.getLocale(), { day: "numeric", month: "short", ...year }).format(date);
  return [t("party_friend_last", [day]), lastTitle].filter(Boolean).join(" · ");
}

/** A friend as a line to press: invites them, or takes the invite back. */
export function inviteChoice(friend, CurtainParty) {
  const asked = CurtainParty.now().active && CurtainParty.friends().invited.includes(friend.key);
  return {
    key: `friend:${friend.key}`,
    label: `${t(asked ? "party_friend_cancel_invite" : "party_friend_invite")}: ${friend.name || t("party_member_unnamed")}`,
    note: lastTogether(friend),
    act: () => (asked ? CurtainParty.cancelInvite(friend.key) : CurtainParty.invite(friend.key).catch((problem) => console.warn("[party] the invite was not sent", problem)))
  };
}

const FRIENDS_SHOWN = 4;

/** The friends who are not in the party yet: the last few, then a way to all of them. [showAll] is only on the party's page. */
export function friendChoices(party, CurtainParty, showAll = null) {
  const { friends } = CurtainParty.friends();
  const inRoom = party.members.map((member) => member.friendKey).filter(Boolean);
  const choices = friends.filter(({ key }) => !inRoom.includes(key)).slice(0, FRIENDS_SHOWN).map((friend) => inviteChoice(friend, CurtainParty));
  if (showAll && friends.length) choices.push({ key: "friends", label: t("party_friends_all", [friends.length]), act: showAll });
  return choices;
}

/** Those in the party who can become a friend. */
function addChoices(party, CurtainParty) {
  return party.members.filter((member) => member.canAdd).map((member) => ({
    key: `add:${member.id}`,
    label: `${t(member.asked ? "party_friend_asked" : "party_friend_add")}: ${member.name || t("party_member_unnamed")}`,
    act: () => member.asked || CurtainParty.addFriend(member.id)
  }));
}

/** What somebody in the party can do; [player] says whether a player asks. */
export function roomChoices(party, CurtainParty, { player = false, showFriends = null } = {}) {
  const choice = (key, label, act) => ({ key, label: t(label), act });
  const people = [...addChoices(party, CurtainParty), ...friendChoices(party, CurtainParty, showFriends)];
  const leave = choice("leave", "party_leave", () => CurtainParty.leave());
  if (!party.host) {
    return party.media && !party.playingPartyTitle ? [choice("open", "party_open_party_title", () => CurtainParty.openTitle()), ...people, leave] : [...people, leave];
  }
  const choices = [];
  if (party.hold?.reason === "BUFFERING") choices.push(choice("go-on", "party_continue_without", () => CurtainParty.goOn()));
  if (player) choices.push(choice("together", "party_start_together", () => CurtainParty.startTogether()));
  choices.push(choice("control", party.guestsControl ? "party_guests_control_on" : "party_guests_control_off", () => CurtainParty.guestsControl(!party.guestsControl)));
  if (player && party.canShareLink) choices.push(choice("link", party.sharesLink ? "party_share_link_on" : "party_share_link_off", () => CurtainParty.shareLink(!party.sharesLink)));
  choices.push(...people, leave, choice("end", "party_end", () => CurtainParty.end()));
  return choices;
}
