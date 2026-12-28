/** The open player in a watch party (PlayerRuntimeControllerParty.kt and PartyPlayerOverlays.kt). */
import { AppScope } from "../../../core/appScope.js";
import { CurtainParty, fileOf } from "../../../core/party/curtainParty.js";
import { PlayerController } from "../../../core/player/playerController.js";
import { I18n } from "../../../i18n/index.js";
import { hostLine, holdLine, lengthLine, mediaLine, memberList, roomChoices, roomLine, statusLine } from "../party/partyWords.js";
import { SetupPage } from "../setup/setupPage.js";

const WATCH_MS = 500;
const AUDIO_GRACE_MS = 8000;
const HOST_NOTICE_MS = 5000;
const LENGTH_NOTICE_MS = 8000;
const MESSAGE_MS = 2200;
const t = (key, params) => I18n.t(key, params || {});
const whole = (value) => (value === null || value === undefined || value === "" || !Number.isInteger(Number(value)) ? null : Number(value));

export function createPlayerPartyMethods() {
  return {
    partyType() {
      const type = String(this.params?.itemType || "").trim().toLowerCase();
      return type === "tv" || type === "show" ? "series" : type;
    },
    canUseParty() {
      return Boolean(String(this.params?.itemId || "").trim() && this.partyType()) && !this.isLivePlayback?.() && !this.isExternalFrameMode?.();
    },
    isPartyButtonAvailable() {
      return AppScope.WATCH_PARTY && this.canUseParty();
    },
    /** In a party everybody jumps together, so nothing is skipped without a press and the speed stays as it is. */
    isInParty: () => CurtainParty.isActive(),

    partyMedia() {
      const source = this.getCurrentStreamCandidate?.() || {};
      const { itemId, videoId, season, episode, itemTitle, playerTitle, poster, playerBackdropUrl, backdrop, playerLogoUrl, logo } = this.params;
      const onThisTv = source.engineFs || source.raw?.engineFs || source.serverPlayback || source.raw?.serverPlayback;
      return {
        contentId: String(itemId),
        contentType: this.partyType(),
        videoId: videoId ? String(videoId) : null,
        season: whole(season),
        episode: whole(episode),
        title: String(itemTitle || playerTitle || ""),
        episodeTitle: this.params.playerEpisodeTitle || this.params.episodeTitle || null,
        poster: poster || null,
        backdrop: playerBackdropUrl || backdrop || null,
        logo: playerLogoUrl || logo || null,
        file: { ...fileOf(source), durationMs: Math.round(Number(this.getPlaybackDurationSeconds()) * 1000) || null },
        streamName: this.getCurrentStreamDisplayName?.() || source.name || null,
        addonName: source.addonName || null,
        // The shared code only lets a link through that holds no key and no sign-in.
        url: onThisTv ? null : String(this.activePlaybackUrl || source.url || "") || null
      };
    },

    /** This player as the party sees it. */
    partyPlayer() {
      const paused = () => Boolean(this.getPlaybackControlPaused());
      const rate = (speed) =>
        Promise.resolve(PlayerController.setPlaybackRate?.(speed))
          .catch(() => false)
          .then((applied) => {
            // From then on it keeps up by jumping instead.
            if (!applied && speed !== 1) this.partySpeedRefused = true;
          });
      return {
        position: () => Math.max(0, Math.round(Number(this.getPlaybackCurrentSeconds()) * 1000) || 0),
        duration: () => Math.max(0, Math.round(Number(this.getPlaybackDurationSeconds()) * 1000) || 0),
        wantsToPlay: () => !paused(),
        // A jump before the sound has been chosen would lose the language somebody prefers on webOS.
        buffering: () => Boolean(!this.hasPresentedPlaybackFrame || this.bufferingActive || this.loadingVisible || this.seekLoading || PlayerController.isWebOsExactSeekInFlight?.() || this.partyWaitsForSound()),
        speedAllowed: () => {
          const rates = PlayerController.getSupportedPlaybackRates?.();
          return !this.partySpeedRefused && !(Array.isArray(rates) && rates.length === 1);
        },
        away: () => document.visibilityState === "hidden",
        play: () => {
          if (!paused()) return;
          this.dismissPauseOverlay?.();
          PlayerController.resume();
          this.paused = false;
          this.partyMoved();
          this.restartStartupWaitOnPlay?.();
        },
        pause: () => {
          if (paused()) return;
          PlayerController.pause();
          this.paused = true;
          this.partyMoved();
        },
        seek: (ms) => {
          this.partySeeking = true;
          try {
            this.seekPlaybackSeconds(ms / 1000);
          } finally {
            this.partySeeking = false;
          }
        },
        speed: (speed) => void rate(speed)
      };
    },
    partyMoved() {
      this.updateMediaSessionPlaybackState?.();
      this.renderControlButtons();
    },
    partyWaitsForSound() {
      if (this.startupAudioPreferenceApplied || !this.isAudioPreferenceDiscoveryPending?.()) return false;
      return Date.now() - Number(this.playerMountStartedAt || 0) < AUDIO_GRACE_MS;
    },
    /** Somebody here is about to move the position. */
    notePartySeek() {
      if (!this.partySeeking) CurtainParty.noteSeek();
    },
    partyKeepsSpeed() {
      if (!CurtainParty.isActive()) return false;
      this.showPartyMessage(t("party_speed_fixed"));
      return true;
    },
    showPartyMessage(text) {
      const toast = this.uiRefs?.aspectToast;
      if (!toast) return;
      toast.textContent = text;
      toast.classList.remove("hidden");
      clearTimeout(this.aspectToastTimer);
      this.aspectToastTimer = setTimeout(() => toast.classList.add("hidden"), MESSAGE_MS);
    },

    bindParty() {
      this.unbindParty();
      if (!AppScope.WATCH_PARTY || !this.canUseParty()) return;
      const root = this.uiRefs?.root;
      if (root && !root.querySelector("#playerPartyPill")) {
        root.insertAdjacentHTML("beforeend", '<div id="playerPartyPill" class="pa-pill hidden" aria-live="polite"></div><div id="playerPartyPanel" class="pa-panel hidden"></div>');
      }
      this.partyHostChanges = CurtainParty.now().hostChanges || 0;
      this.stopParty = CurtainParty.subscribe(() => this.partyChanged());
      this.partyTimer = setInterval(() => this.followParty(), WATCH_MS);
      this.renderPartyPill();
    },
    unbindParty() {
      this.stopParty?.();
      this.stopParty = null;
      clearInterval(this.partyTimer);
      clearTimeout(this.partyNoticeTimer);
      this.partyNotice = null;
      this.partyPlaying = null;
      this.partySpeedRefused = false;
      CurtainParty.detach();
      this.dismissPartyPanel();
    },
    /** Hands the player over once it plays, and again when it plays something else. */
    followParty() {
      if (!CurtainParty.isActive() && !this.partyPanelVisible) return;
      const ready = this.hasPresentedPlaybackFrame && Number(this.getPlaybackDurationSeconds()) > 0 && !this.isStartupErrorVisible?.();
      const playing = ready ? [this.params?.videoId, this.params?.itemId, this.activePlaybackUrl].join("|") : null;
      if (playing === this.partyPlaying) return;
      this.partyPlaying = playing;
      if (!playing) CurtainParty.detach();
      else {
        if (CurtainParty.isActive() && Number(this.getPlaybackSpeed?.()) !== 1) void PlayerController.setPlaybackRate?.(1);
        void CurtainParty.attach(this.partyPlayer(), this.partyMedia())
          .then(() => this.partyPanelVisible && this.renderPartyPanel())
          .catch((problem) => {
            this.partyPlaying = null;
            console.warn("[party] the player could not be handed over", problem);
          });
      }
    },
    partyChanged() {
      const party = CurtainParty.now();
      if ((party.hostChanges || 0) !== this.partyHostChanges) {
        this.partyHostChanges = party.hostChanges || 0;
        if (party.active) this.partyNote(hostLine(party), HOST_NOTICE_MS);
      }
      if (party.active && party.lengthDifferenceMs && this.partyLengthSaid !== this.partyPlaying) {
        this.partyLengthSaid = this.partyPlaying;
        this.partyNote(lengthLine(party.lengthDifferenceMs), LENGTH_NOTICE_MS);
      }
      this.renderPartyPill();
      if (this.partyPanelVisible) this.renderPartyPanel();
      if (this.partyWasActive !== party.active) {
        this.partyWasActive = party.active;
        this.renderControlButtons();
      }
    },
    partyNote(text, ms) {
      this.partyNotice = text;
      clearTimeout(this.partyNoticeTimer);
      this.partyNoticeTimer = setTimeout(() => {
        this.partyNotice = null;
        this.renderPartyPill();
      }, ms);
    },
    /** Waiting and news are always said; how it stands only with the buttons. */
    renderPartyPill() {
      const pill = this.uiRefs?.root?.querySelector("#playerPartyPill");
      if (!pill) return;
      const party = CurtainParty.now();
      let text = "";
      if (party.active && !this.partyPanelVisible) {
        text = party.hold ? holdLine(party.hold) : this.partyNotice || (this.controlsVisible ? t("party_chip", [party.members.length, statusLine(party)]) : "");
      }
      if (pill.textContent !== text) pill.textContent = text;
      pill.classList.toggle("hidden", !text);
    },

    togglePartyPanel() {
      if (this.partyPanelVisible) return this.dismissPartyPanel();
      this.partyPanelVisible = true;
      this.partyPage = new SetupPage();
      const panel = this.uiRefs.root.querySelector("#playerPartyPanel");
      panel.textContent = "";
      panel.append(this.partyPage.node);
      panel.classList.remove("hidden");
      this.partySeen = null;
      this.setControlsVisible?.(false);
      this.renderPartyPill();
      this.renderPartyPanel();
      this.followParty();
    },
    dismissPartyPanel() {
      if (!this.partyPanelVisible) return;
      this.partyPanelVisible = false;
      this.partyPage = null;
      const panel = this.uiRefs?.root?.querySelector("#playerPartyPanel");
      panel?.classList.add("hidden");
      if (panel) panel.textContent = "";
      this.renderPartyPill();
    },
    renderPartyPanel() {
      const party = CurtainParty.now();
      const seen = JSON.stringify([party, CurtainParty.friends(), this.partyStarting, party.active && statusLine(party)], (key, value) => (key === "driftMs" || key === "sharedUrl" ? undefined : value));
      if (seen === this.partySeen) return;
      this.partySeen = seen;
      if (party.active) {
        const lines = [{ text: roomLine(party), kind: "strong" }, { text: party.code || "", kind: "party-code" }, { text: statusLine(party) }];
        if (party.media) lines.push({ text: mediaLine(party.media) });
        this.partyPage.show({ lines, choices: roomChoices(party, CurtainParty, { player: true }), side: memberList(party) });
        return;
      }
      const start = async () => {
        this.partyStarting = true;
        this.renderPartyPanel();
        const failed = await CurtainParty.start().then(() => false, () => true);
        this.partyStarting = false;
        if (failed) this.showPartyMessage(t("party_problem_unreachable"));
        if (this.partyPanelVisible) this.renderPartyPanel();
      };
      this.partyPage.show({
        lines: [{ text: t("party_title"), kind: "title" }, { text: t(this.partyStarting ? "party_connecting" : "party_create_description") }, { text: t("party_untried"), kind: "note" }],
        choices: this.partyStarting ? [] : [{ key: "start", label: t("party_create"), act: () => void start() }, { key: "close", label: t("party_close"), act: () => this.dismissPartyPanel() }]
      });
    },
    handlePartyPanelKey(event) {
      if (![13, 37, 38, 39, 40].includes(event?.keyCode)) return false;
      this.partyPage.onKeyDown(event);
      return true;
    },
    pressPartyPanel(target) {
      return Boolean(this.partyPanelVisible && this.partyPage.onPointerSurfaceActivate(target));
    }
  };
}
