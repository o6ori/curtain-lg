/** A guest choosing a source for the party's title: the host's link, when it is shared, and which source is the host's. */
import { CurtainParty } from "../../../core/party/curtainParty.js";
import { onRules } from "../../../core/streams/streamRanker.js";

export function createStreamScreenPartyMethods() {
  return {
    partyTitle() {
      const { videoId, itemId, season, episode } = this.params || {};
      return CurtainParty.titleFor({ videoId: videoId || itemId, season, episode });
    },
    getPartySharedEntry() {
      const media = this.partyTitle();
      const url = media?.sharedUrl;
      if (!url) return (this.partyShared = null);
      if (this.partyShared?.url !== url) {
        const name = media.streamName || media.title;
        const raw = { name, url, behaviorHints: {}, addonName: media.addonName || "", partyShared: true };
        const host = CurtainParty.now().members.find((member) => member.host)?.name || "";
        this.partyShared = { id: `party-shared:${url}`, name, url, behaviorHints: {}, sources: [], qualityValue: -1, subtitles: [], addonName: raw.addonName, raw, partyShared: true, partyHostName: host };
      }
      return this.partyShared;
    },
    /** "SAME_FILE" or "LIKELY_SAME" when it is the host's, or null. */
    isPartySourceStream(stream) {
      if (!stream || stream.partyShared || !this.partyTitle()) return null;
      const match = CurtainParty.match(stream);
      return ["SAME_FILE", "LIKELY_SAME"].includes(match) ? match : null;
    },
    bindStreamParty() {
      this.unbindStreamParty();
      const seen = () => JSON.stringify([this.partyTitle(), CurtainParty.matched()]);
      let before = seen();
      const stopRules = onRules(() => this.requestRender());
      const stopParty = CurtainParty.subscribe(() => {
        const now = seen();
        if (now === before) return;
        const had = this.partyShared;
        before = now;
        this._filteredStreamsCache = null;
        if (this.getPartySharedEntry() && !had && !this.streamUserMovedFocus) this.focusState = { zone: "card", row: 0, action: "play" };
        this.requestRender();
      });
      this.stopStreamParty = () => {
        stopRules();
        stopParty();
      };
    },
    unbindStreamParty() {
      this.stopStreamParty?.();
      this.stopStreamParty = null;
      this.partyShared = null;
    }
  };
}
