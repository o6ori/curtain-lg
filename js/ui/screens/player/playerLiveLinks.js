/** What the player does for a game opened on the Sports page: another link when one stops, and no mark kept anywhere. */
import { I18n } from "../../../i18n/index.js";
import { PlayerController } from "../../../core/player/playerController.js";
import { liveStallWatch, nextLiveLink } from "./liveLinks.js";

export const LiveLinksMethods = {
  isSportsGame() {
    return this.params?.returnToPageOnBack === "sports";
  },

  watchLiveLinks() {
    this.stopWatchingLiveLinks();
    if (!this.isSportsGame()) return;
    this.liveLinks = this.params.streamCandidates || [];
    this.liveLink = String(this.params.streamUrl || "");
    this.failedLiveLinks = new Set();
    const watch = liveStallWatch();
    this.liveLinkTimer = setInterval(() => {
      const url = this.currentLiveLink();
      const verdict = watch({
        now: Date.now(),
        url,
        at: this.getPlaybackCurrentSeconds(),
        shouldMove: !this.paused && !document.hidden && !this.startupErrorMessage,
        hasAnotherLink: Boolean(nextLiveLink(this.liveLinks, url, this.failedLiveLinks))
      });
      // It has played well for a while, so a link that failed before may be tried again next time.
      if (verdict === "healthy") this.failedLiveLinks.clear();
      if (verdict !== "stalled" || navigator.onLine === false || this.goToNextLiveLink()) return;
      void PlayerController.stop();
      this.showStartupError("", { reason: "live-stall", details: [] });
    }, 1000);
  },

  stopWatchingLiveLinks() {
    clearInterval(this.liveLinkTimer);
    this.liveLinkTimer = null;
    this.failedLiveLinks = null;
  },

  /** A link that needs headers plays from an address of this TV, so the player's own address is only sometimes a link. */
  currentLiveLink() {
    const playing = String(this.activePlaybackUrl || "");
    if (this.liveLinks.some(({ url }) => url === playing)) this.liveLink = playing;
    return this.liveLink;
  },

  /** True when the next link is opening. With none left they may all be tried again. */
  goToNextLiveLink() {
    if (!this.failedLiveLinks || !this.isSportsGame()) return false;
    const current = this.currentLiveLink();
    this.failedLiveLinks.add(current);
    const next = nextLiveLink(this.liveLinks, current, this.failedLiveLinks);
    if (!next) {
      this.failedLiveLinks.clear();
      return false;
    }
    this.liveLink = next.url;
    this.loadingVisible = true;
    this.loadingTorrentStatus = I18n.t("player_live_next_link");
    this.updateLoadingVisibility?.();
    this.refreshLoadingOverlayPresentation?.();
    this.syncLoadingOverlayStatus?.();
    void this.playStreamCandidate({ ...next }, { mountToken: this.playerMountToken });
    return true;
  }
};
