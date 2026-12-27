/**
 * Two games picked on the Sports page. LG plays one video at a time in an app, so one game plays and the other is a
 * press away, as on a Fire TV that can't play two (TwoGamesScreen.kt).
 */
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";

const WORDS_STAY_MS = 6000;
const SWAP_KEYS = [13, 37, 39];
const BUTTON_KEYS = [38, 40];

/** What the player needs for [game], one of the Sports page's; [other] is the game that waits. */
export function gameParams(game, { artwork = null, other = null } = {}) {
  return {
    itemType: "channel",
    returnToPageOnBack: "sports",
    itemId: "",
    itemTitle: game.title,
    playerTitle: game.title,
    playerBackdropUrl: artwork,
    streamUrl: game.links[0].url,
    streamCandidates: game.links.map(({ url, name, headers }) => ({
      url,
      name,
      title: name,
      addonName: name,
      behaviorHints: { notWebReady: false, proxyHeaders: { request: headers } }
    })),
    game,
    otherGame: other
  };
}

export const TwoGamesMethods = {
  /** Says for a while which game waits. */
  tellOtherGame() {
    this.stopTellingOtherGame();
    const other = this.params?.otherGame;
    if (!other) return;
    this.otherGameNote = document.createElement("div");
    this.otherGameNote.className = "pa-pill";
    this.otherGameNote.textContent = I18n.t("sports_two_other", [other.title]);
    this.uiRefs?.root?.append(this.otherGameNote);
    this.buttonsAsked = false;
    // Counted from the first picture: a game whose first link is dead takes a while.
    const wait = () => {
      const playing = this.hasPresentedPlaybackFrame;
      this.otherGameTimer = setTimeout(() => (playing ? this.stopTellingOtherGame() : wait()), playing ? WORDS_STAY_MS : 500);
    };
    wait();
  },

  stopTellingOtherGame() {
    clearTimeout(this.otherGameTimer);
    this.otherGameNote?.remove();
    this.otherGameNote = null;
  },

  /**
   * OK, left or right go to the other game, which comes back at its live moment; up or down ask for the buttons.
   * The buttons a player shows by itself when it starts do not take those keys.
   */
  swapGames(event) {
    const { game, otherGame } = this.params || {};
    if (!otherGame) return false;
    if (!this.controlsVisible) this.buttonsAsked = false;
    if (this.buttonsAsked) return false;
    const swap = SWAP_KEYS.includes(event?.keyCode);
    if (!swap && !BUTTON_KEYS.includes(event?.keyCode)) return false;
    event.stopPropagation?.();
    event.stopImmediatePropagation?.();
    if (!swap) {
      this.buttonsAsked = true;
      this.setControlsVisible(true, { focus: true });
    } else if (!event.repeat) {
      void Router.navigate("player", gameParams(otherGame, { other: game }), { skipStackPush: true, replaceHistory: true });
    }
    return true;
  }
};
