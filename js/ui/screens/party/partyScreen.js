/** Settings, Watch party (PartyScreen.kt): start or join a party, or see the one this TV is in. */
import { CurtainParty } from "../../../core/party/curtainParty.js";
import { QrCodeGenerator } from "../../../core/qr/qrCodeGenerator.js";
import { I18n } from "../../../i18n/index.js";
import { NuvioDialog } from "../../components/nuvioDialog.js";
import { SetupPage } from "../setup/setupPage.js";
import { CodePad } from "./codePad.js";
import { friendChoices, inviteChoice, lastTogether, mediaLine, memberList, roomChoices, roomLine, statusLine } from "./partyWords.js";

const t = (key, params) => I18n.t(key, params || {});

function make(className, ...children) {
  const node = document.createElement("div");
  node.className = className;
  node.append(...children);
  return node;
}

/** Two pictures, as an iPhone and an Android phone each read only one way of writing a text message. */
async function inviteCodes(code) {
  const body = encodeURIComponent(t("party_invite_text", [code]));
  const one = async (link, label) => {
    const canvas = document.createElement("canvas");
    await QrCodeGenerator.generate(canvas, link, 300);
    const picture = document.createElement("img");
    picture.className = "su-code";
    picture.src = canvas.toDataURL("image/png");
    return make("pa-invite", picture, make("su-note", label));
  };
  const codes = await Promise.all([one(`sms:/open?addresses=&body=${body}`, t("party_qr_iphone")), one(`sms:?body=${body}`, t("party_qr_android"))]);
  return make("pa-invites", make("su-body", t("party_invite_qr")), make("pa-invite-row", ...codes));
}

export const PartyScreen = {
  container: null,

  mount() {
    this.container = document.getElementById("watchParty");
    this.container.style.display = "block";
    this.page = new SetupPage();
    this.container.append(this.page.node);
    this.joining = null;
    this.busy = false;
    this.failed = false;
    this.friendsPage = null;
    this.stop = CurtainParty.subscribe(() => this.show());
    this.show();
  },

  async act(work) {
    if (this.busy) return;
    this.busy = true;
    this.failed = false;
    this.show();
    const done = await work().catch((problem) => {
      console.warn("The watch party did not start", problem);
      this.failed = true;
      return null;
    });
    this.busy = false;
    if (this.joining && done === false) this.joining.wrong(t("party_code_invalid"));
    else this.joining = null;
    this.show();
  },

  show() {
    if (!this.page) return;
    const party = CurtainParty.now();
    if (this.friendsPage && !CurtainParty.friends().friends.length) this.friendsPage = null;
    if (this.friendsPage) this.showFriends();
    else if (party.active) this.showRoom(party);
    else this.showStart(party);
  },

  openFriends() {
    this.friendsPage = { removing: false };
    this.seen = null;
    this.show();
  },

  /** Every friend, with a way to remove them. */
  showFriends() {
    const { friends } = CurtainParty.friends();
    const { removing } = this.friendsPage;
    const seen = JSON.stringify([friends, removing, CurtainParty.friends().invited, CurtainParty.now().active]);
    if (seen === this.seen) return;
    this.seen = seen;
    const removal = (friend) => ({ key: `friend:${friend.key}`, label: `${t("party_friend_remove")}: ${friend.name || t("party_member_unnamed")}`, note: lastTogether(friend), act: () => this.askRemove(friend) });
    const turn = () => {
      this.friendsPage = { removing: !removing };
      this.show();
    };
    this.page.show({
      lines: [{ text: t("party_friends"), kind: "title" }, { text: t("party_friends_page_subtitle", [friends.length]) }],
      choices: [...friends.map((friend) => (removing ? removal(friend) : inviteChoice(friend, CurtainParty))), { key: "removing", label: t(removing ? "party_friends_remove_done" : "party_friends_remove"), act: turn }]
    });
  },

  askRemove(friend) {
    const close = () => dialog.destroy();
    const dialog = new NuvioDialog({
      title: t("party_friend_remove_title", [friend.name]),
      subtitle: t("party_friend_remove_body"),
      suppressEnterUntilKeyUp: true,
      buttons: [
        { label: t("party_not_now"), key: "no", onAction: close },
        {
          label: t("party_friend_remove"),
          key: "yes",
          danger: true,
          onAction: () => {
            CurtainParty.removeFriend(friend.key);
            close();
          }
        }
      ]
    });
    dialog.mount();
  },

  showStart(party) {
    this.seen = null;
    const lines = [{ text: t("party_title"), kind: "strong" }, { text: t("party_stage_headline"), kind: "title" }];
    if (party.endedByHost) lines.push({ text: t("party_ended_by_host"), kind: "strong" });
    if (this.failed) lines.push({ text: t("party_problem_unreachable"), kind: "strong" });
    lines.push({ text: t(this.busy ? "party_connecting" : "party_stage_lead") }, { text: t("party_untried"), kind: "note" });
    if (CurtainParty.hasFriends()) void CurtainParty.openForFriends().catch(() => {});
    else lines.push({ text: t("party_friends_hint"), kind: "note" });
    const join = () => {
      CurtainParty.endSeen();
      this.joining = new CodePad({ title: t("party_join_title"), done: (code) => void this.act(() => CurtainParty.join(code)) });
      this.show();
    };
    this.page.show({
      lines,
      choices: this.joining || this.busy ? [] : [{ key: "start", label: t("party_start_title"), act: () => void this.act(() => CurtainParty.start()) }, { key: "join", label: t("party_join_title"), act: join }, ...friendChoices(party, CurtainParty, () => this.openFriends())],
      side: this.joining?.node
    });
  },

  showRoom(party) {
    if (this.shownCode !== party.code) {
      this.shownCode = party.code;
      this.invites = null;
      void inviteCodes(party.code).then((node) => {
        if (CurtainParty.now().code !== party.code) return;
        this.invites = node;
        this.show();
      });
    }
    // About ten times a second something may have moved: only what can be seen is drawn again.
    const seen = JSON.stringify([party, CurtainParty.friends(), Boolean(this.invites), statusLine(party)], (key, value) => (key === "driftMs" || key === "sharedUrl" ? undefined : value));
    if (seen === this.seen && this.page.choices.length) return;
    this.seen = seen;
    const lines = [{ text: roomLine(party), kind: "strong" }, { text: party.code || "", kind: "party-code" }, { text: statusLine(party) }];
    if (party.media) lines.push({ text: mediaLine(party.media) });
    const side = make("pa-side", memberList(party));
    if (party.host && this.invites) side.append(this.invites);
    this.page.show({ lines, choices: roomChoices(party, CurtainParty, { showFriends: () => this.openFriends() }), side });
  },

  onKeyDown(event) {
    if (this.joining && !this.busy) this.joining.onKeyDown(event);
    else this.page.onKeyDown(event);
  },

  onPointerSurfaceActivate(target) {
    if (this.joining && this.joining.press(target)) return true;
    return this.page.onPointerSurfaceActivate(target);
  },

  consumeBackRequest() {
    if (!this.joining && !this.friendsPage) return false;
    this.seen = null;
    if (this.friendsPage?.removing) this.friendsPage = { removing: false };
    else if (this.friendsPage) this.friendsPage = null;
    else this.joining = null;
    this.show();
    return true;
  },

  cleanup() {
    this.stop?.();
    this.page?.node.remove();
    this.page = null;
    this.joining = null;
    this.friendsPage = null;
    this.seen = null;
    this.shownCode = null;
    if (this.container) this.container.style.display = "none";
  }
};
