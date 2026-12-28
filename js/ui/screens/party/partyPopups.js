/** Friend requests, invites and "now your friend", wherever somebody is in the app (PartyFriendOverlays). */
import { CurtainParty } from "../../../core/party/curtainParty.js";
import { I18n } from "../../../i18n/index.js";
import { AmbientMode } from "../../ambient/ambientMode.js";
import { NuvioDialog } from "../../components/nuvioDialog.js";
import { Router } from "../../navigation/routerState.js";
import { partyFace } from "./partyWords.js";

/** A press that was meant for what was there before answers nothing. */
const READY_AFTER_MS = 400;
const NOTICE_MS = 5000;
const LOOK_AGAIN_MS = 1000;
const t = (key, params) => I18n.t(key, params || {});

function inviteWords(invite) {
  const lines = [invite.title ? t("party_invite_detail", [invite.title, invite.host, invite.watching]) : t("party_invite_detail_nothing", [invite.host, invite.watching])];
  if (invite.profile !== null) lines.push(t(invite.locked ? "party_invite_for_locked_profile" : "party_invite_for_profile", [invite.profile]));
  if (CurtainParty.now().active) lines.push(t("party_invite_leaves_current"));
  return lines.join("\n");
}

/** [toast] shows a short note; [enter] opens another profile. */
export function showPartyPopups({ toast, enter }) {
  let open = null;
  let again = null;
  let noted = 0;

  const close = () => {
    const { dialog } = open;
    open = null;
    dialog.destroy();
  };

  const ask = ({ key, face, corner, title, body, yes, onYes, onNo }) => {
    const readyAt = Date.now() + READY_AFTER_MS;
    const answer = (act) => () => {
      if (Date.now() < readyAt || open?.key !== key) return;
      close();
      act();
    };
    const dialog = new NuvioDialog({
      title,
      subtitle: body,
      widthVw: 40,
      onDismiss: (reason) => {
        if (open?.dialog !== dialog) return;
        open = null;
        // The screensaver closes every pop-up; this one comes back after it.
        if (reason !== "ambient") onNo();
      },
      buttons: [
        { label: yes, key: "yes", onAction: answer(onYes) },
        { label: t("party_not_now"), key: "no", onAction: answer(onNo) }
      ]
    });
    open = { key, dialog };
    dialog.mount();
    const head = document.createElement("div");
    head.className = "pa-ask";
    const words = dialog._titleEl;
    words.parentNode.insertBefore(head, words);
    head.append(partyFace(face), words);
    if (corner) dialog._backdrop.classList.add("pa-invited");
  };

  const look = () => {
    clearTimeout(again);
    const { request, invite, added } = CurtainParty.friends();
    if (added && added.at !== noted) {
      noted = added.at;
      toast(t("party_friend_added", [added.name]), NOTICE_MS);
      CurtainParty.addedSeen();
    }
    // An invite waits while a film is on, and while the screensaver is.
    const canInvite = invite && Router.getCurrent?.() !== "player" && !AmbientMode.showing;
    const key = request ? `request:${request.id}` : canInvite ? `invite:${invite.id}` : null;
    if (open && open.key !== key) close();
    if (!open && request) {
      ask({
        key,
        face: request,
        title: t("party_friend_request_title", [request.name]),
        body: t("party_friend_request_body", [request.name]),
        yes: t("party_friend_request_accept"),
        onYes: () => CurtainParty.answerRequest(true),
        onNo: () => CurtainParty.answerRequest(false)
      });
    } else if (!open && canInvite && !document.querySelector(".nuvio-dialog-backdrop")) {
      const { profile } = invite;
      ask({
        key,
        face: invite,
        corner: true,
        title: profile === null ? t("party_invite_title", [invite.name]) : t("party_invite_title_for", [invite.name, profile]),
        body: inviteWords(invite),
        yes: invite.locked ? t("party_invite_later") : profile === null ? t("party_invite_join") : t("party_invite_join_as", [profile]),
        onYes: () => void CurtainParty.joinInvite().then((first) => first && enter(first)),
        onNo: () => CurtainParty.dismissInvite()
      });
    }
    if (invite || request) again = setTimeout(look, LOOK_AGAIN_MS);
  };
  CurtainParty.subscribe(look);
  look();
}
