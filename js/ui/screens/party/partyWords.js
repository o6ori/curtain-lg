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

/** Who is in the party. */
export function memberList(party) {
  const list = make("pa-members");
  list.append(
    make("su-body", t("party_in_the_party")),
    ...party.members.map((member) => {
      const name = member.name || t("party_member_unnamed");
      const row = make("pa-member");
      const face = make("pa-face", name.charAt(0).toUpperCase());
      if (/^#[0-9a-f]{6}$/i.test(member.colour || "")) face.style.background = member.colour;
      const words = make("pa-name", name);
      if (role(member)) words.append(make("pa-role", role(member)));
      row.append(face, words, make(`pa-status is-${member.status.toLowerCase()}`, t(`party_member_${member.status.toLowerCase()}`)));
      return row;
    })
  );
  return list;
}

/** What somebody in the party can do; [player] says whether a player asks. */
export function roomChoices(party, CurtainParty, { player = false } = {}) {
  const choice = (key, label, act) => ({ key, label: t(label), act });
  const leave = choice("leave", "party_leave", () => CurtainParty.leave());
  if (!party.host) {
    return party.media && !party.playingPartyTitle ? [choice("open", "party_open_party_title", () => CurtainParty.openTitle()), leave] : [leave];
  }
  const choices = [];
  if (party.hold?.reason === "BUFFERING") choices.push(choice("go-on", "party_continue_without", () => CurtainParty.goOn()));
  if (player) choices.push(choice("together", "party_start_together", () => CurtainParty.startTogether()));
  choices.push(choice("control", party.guestsControl ? "party_guests_control_on" : "party_guests_control_off", () => CurtainParty.guestsControl(!party.guestsControl)));
  if (player && party.canShareLink) choices.push(choice("link", party.sharesLink ? "party_share_link_on" : "party_share_link_off", () => CurtainParty.shareLink(!party.sharesLink)));
  choices.push(leave, choice("end", "party_end", () => CurtainParty.end()));
  return choices;
}
