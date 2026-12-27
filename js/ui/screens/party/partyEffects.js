/** What a party does anywhere in the app: it takes a guest to the title, and says when the host ended it. */
import { CurtainParty } from "../../../core/party/curtainParty.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";

const TOAST_MS = 3000;
let timer = null;

function toast(text) {
  let node = document.getElementById("partyToast");
  if (!node) {
    node = document.createElement("div");
    node.id = "partyToast";
    node.className = "party-toast";
    node.setAttribute("role", "status");
    document.body.appendChild(node);
  }
  node.textContent = text;
  node.classList.add("is-visible");
  clearTimeout(timer);
  timer = setTimeout(() => node.classList.remove("is-visible"), TOAST_MS);
}

export function partyStreamParams(media) {
  return {
    itemId: media.contentId,
    itemType: media.contentType,
    videoId: media.videoId || media.contentId,
    itemTitle: media.title || "",
    playerTitle: media.title || "",
    poster: media.poster || null,
    backdrop: media.backdrop || null,
    logo: media.logo || null,
    season: media.season ?? null,
    episode: media.episode ?? null,
    episodeTitle: media.episodeTitle || "",
    episodes: [],
    manualSelection: true
  };
}

export function installPartyEffects() {
  CurtainParty.onTitle((media) => {
    // From one film to the next, the player that is open makes way.
    const replaces = ["player", "stream"].includes(Router.getCurrent?.());
    void Router.navigate("stream", partyStreamParams(media), replaces ? { skipStackPush: true, replaceHistory: true } : {});
  });
  let ended = false;
  CurtainParty.subscribe((party) => {
    if (party.endedByHost && !ended) toast(I18n.t("party_ended_by_host", {}));
    ended = Boolean(party.endedByHost);
  });
}
