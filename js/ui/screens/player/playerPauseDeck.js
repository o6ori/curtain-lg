/**
 * What stands over the film while it is paused, as on the Fire TV (V2PauseScreen.kt): ways out at the top left, what is on
 * at the top right, the logo with the three thumbs, and Play, the timeline and the choices at the bottom. It takes the
 * place of the usual buttons, which still do the work: the choices are the same actions.
 */
import { PrivateViewing } from "../../../core/privacy/privateViewing.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { PlayerController } from "../../../core/player/playerController.js";
import { contentTextDirection } from "../../../core/util/contentTextDirection.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/router.js";
import { pauseEpisode, pauseLanding, pauseRows, pauseStep, THUMBS } from "./pauseDeckMoves.js";
import { isSelectKeyCode } from "./playerScreenHelpers-01-clock-formatter-cache.js";
import { formatTime } from "./playerScreenHelpers-07-detect-track-language-variant.js";

const WAYS = { 37: "left", 38: "up", 39: "right", 40: "down" };
const CHOICES = ["audioTrack", "subtitleDialog", "source", "episodes", "chapters", "party", "sleepTimer", "more"];
const OUT = { back: ["pause_screen_back", "back"], restart: ["player_pill_restart", "restart"], next: ["player_pill_next_episode", "next"] };
const THUMB_WORDS = { NOT_FOR_ME: "scout_rate_not_for_me", LIKE: "scout_rate_like", LOVE: "scout_rate_love" };
const t = (key, values = {}) => I18n.t(key, values);

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};
const press = (className, key, ...inside) => {
  const node = make(`${className} focusable`);
  node.dataset.pauseKey = key;
  node.append(...inside);
  return node;
};
const write = (node, text) => {
  if (node.textContent !== text) node.textContent = text;
};

function build(root) {
  const parts = { root };
  parts.out = make("pd-out");
  Object.entries(OUT).forEach(([key, [label, icon]]) => {
    parts[key] = press("pd-icon", key, make(`pd-art pd-art-${icon}`), make("pd-icon-name", t(label)));
    parts.out.append(parts[key]);
  });
  parts.name = make("pd-name");
  parts.episode = make("pd-episode");
  const on = make("pd-on");
  parts.privately = make("cp-private", t("private_viewing_mark"));
  on.append(parts.privately, parts.name, parts.episode);

  parts.logo = document.createElement("img");
  parts.logo.className = "pd-logo";
  parts.logo.alt = "";
  parts.logo.onload = () => parts.middle.classList.add("drawn");
  parts.letters = make("pd-letters");
  parts.thumbs = make("pd-thumbs");
  THUMBS.forEach((thumb) => {
    const key = `thumb:${thumb}`;
    parts[key] = press("pd-pill", key, make(`pd-thumb pd-thumb-${thumb.toLowerCase()}`), make("", t(THUMB_WORDS[thumb])));
    parts.thumbs.append(parts[key]);
  });
  parts.hint = make("pd-hint", t("pause_screen_rate_hint"));
  parts.middle = make("pd-middle");
  parts.middle.append(parts.logo, parts.letters, parts.thumbs, parts.hint);

  parts.play = press("pd-play", "play", make("pd-art pd-art-play"));
  parts.elapsed = make("pd-time");
  parts.left = make("pd-time");
  parts.bar = press("pd-bar", "bar");
  const track = make("pd-track");
  parts.buffered = make("pd-buffered");
  parts.fill = make("pd-fill");
  parts.dot = make("pd-dot");
  track.append(parts.buffered, parts.fill);
  parts.bar.append(track, parts.dot);
  const film = make("pd-film");
  film.dir = "ltr";
  film.append(parts.play, parts.elapsed, parts.bar, parts.left);
  parts.choices = make("pd-choices");
  const bottom = make("pd-bottom");
  bottom.append(parts.middle, film, parts.choices);
  root.append(parts.out, on, bottom);
  return parts;
}

export const PauseDeckMethods = {
  isPauseDeckShown() {
    return Boolean(
      this.uiRefs?.pauseDeck &&
      this.controlsVisible &&
      this.getPlaybackControlPaused() &&
      this.hasPresentedPlaybackFrame &&
      !this.loadingVisible &&
      !this.nextEpisodeLaunching &&
      !this.stillWatchingPromptVisible &&
      !this.moreActionsVisible &&
      !this.streamInfoVisible &&
      !this.isExternalFrameMode() &&
      !this.isStartupErrorVisible() &&
      !this.isDialogOpen() &&
      !this.isPostPlayVisible() &&
      !this.isPostPlayLoading() &&
      !PlayerController.isPlaybackEnded?.() &&
      !this.isLivePlayback()
    );
  },

  /** Brings the pause screen in line with the player. Called whenever something it shows may have changed. */
  renderPauseDeck() {
    const root = this.uiRefs?.pauseDeck;
    if (!root) return;
    const shown = this.isPauseDeckShown();
    if (shown !== this.pauseDeckOpen) {
      this.pauseDeckOpen = shown;
      root.classList.toggle("hidden", !shown);
      this.uiRefs.root.classList.toggle("pause-deck-open", shown);
      if (shown) {
        this.followThumb();
        root.querySelector(".cp-private")?.classList.toggle("absent", !PrivateViewing.now());
      }
    }
    if (!shown) {
      if (!this.getPlaybackControlPaused()) this.pauseDeckAt = "play";
      return;
    }
    const parts = this.pauseDeckParts?.root === root ? this.pauseDeckParts : (this.pauseDeckParts = build(root));
    const actions = this.getControlDefinitions().map(({ action }) => action);
    this.pauseDeckRows = pauseRows({
      next: actions.includes("playNextEpisode"),
      rates: Boolean(this.pauseDeckThumb?.shown),
      choices: CHOICES.filter((action) => actions.includes(action))
    });
    this.writePauseTitle(parts);
    this.writePauseChoices(parts);
    this.renderPauseTimeline();
    this.focusPauseDeck(pauseLanding(this.pauseDeckRows, this.pauseDeckAt || "play"));
  },

  writePauseTitle(parts) {
    const meta = this.pauseOverlayMeta || this.buildPauseOverlayMeta();
    const { season = null, episode = null } = this.params || {};
    write(parts.name, meta.title);
    write(parts.letters, meta.title);
    parts.name.dir = parts.letters.dir = contentTextDirection(meta.title);
    write(parts.episode, pauseEpisode({ season, episode: Number(episode) > 0 ? episode : null, title: meta.episodeTitle, year: meta.releaseYear }, t));
    const logo = meta.logoUrl || "";
    if (parts.logoShown !== logo) {
      parts.logoShown = logo;
      parts.middle.classList.remove("drawn");
      if (logo) parts.logo.src = logo;
      else parts.logo.removeAttribute("src");
    }
    parts.next.classList.toggle("hidden", !this.pauseDeckRows.out.includes("next"));
    parts.middle.classList.toggle("hidden", this.isSkipIntroButtonFocusable());
    parts.middle.classList.toggle("no-thumbs", !this.pauseDeckRows.thumbs.length);
    THUMBS.forEach((thumb) => parts[`thumb:${thumb}`].classList.toggle("picked", this.pauseDeckThumb?.thumb === thumb));
  },

  writePauseChoices(parts) {
    const words = this.pauseDeckRows.choices.map((key) => [key, this.pauseChoiceWords(key.slice("choice:".length))]);
    const written = JSON.stringify(words);
    if (parts.choicesWritten === written) return;
    parts.choicesWritten = written;
    parts.choices.textContent = "";
    words.forEach(([key, label]) => parts.choices.append((parts[key] = press("pd-pill", key, make("", label)))));
  },

  /** What a choice is set to, where that can be said, else what it is. */
  pauseChoiceWords(action) {
    if (action === "audioTrack") {
      const chosen = this.getAudioEntries().find((entry) => entry.selected);
      return chosen?.languageText || chosen?.label || t("cd_audio_tracks");
    }
    if (action === "subtitleDialog") {
      const chosen = ["addons", "builtIn"].reduce((found, tab) => found || this.getSubtitleEntries(tab).find((entry) => entry.selected && entry.id !== "subtitle-off"), null);
      if (!chosen) return t("pause_screen_subtitles_off");
      return t("pause_screen_subtitles", [chosen.languageLabel || chosen.label]);
    }
    return this.getControlDefinitions().find((control) => control.action === action)?.title || "";
  },

  /** The timeline alone, for every step of a held key. */
  renderPauseTimeline() {
    const parts = this.pauseDeckParts;
    if (!this.pauseDeckOpen || !parts) return;
    const length = this.getPlaybackDisplayDurationSeconds();
    const now = this.seekPreviewSeconds != null ? Number(this.seekPreviewSeconds) : this.getPlaybackDisplayCurrentSeconds();
    const share = (seconds) => (length > 0 ? Math.min(1, Math.max(0, seconds / length)) : 0);
    write(parts.elapsed, formatTime(now));
    write(parts.left, formatTime(Math.max(0, length - now)));
    parts.fill.style.transform = `scaleX(${share(now)})`;
    parts.buffered.style.transform = `scaleX(${share(Math.max(now, this.getPlaybackBufferedSeconds() || 0))})`;
    parts.dot.style.left = `${share(now) * 100}%`;
  },

  /** Gives the remote to [at]; the player's own idea of the focus follows, because seeking and the choices go by it. */
  focusPauseDeck(at) {
    this.pauseDeckAt = at;
    const choice = at.startsWith("choice:") ? at.slice("choice:".length) : "";
    this.stickyProgressFocus = at === "bar";
    this.controlFocusZone = at === "bar" ? "progress" : at === "skip" ? "skipIntro" : "buttons";
    this.controlFocusIndex = choice ? Math.max(0, this.getControlDefinitions().findIndex((control) => control.action === choice)) : 0;
    this.pauseDeckParts.root.querySelectorAll("[data-pause-key]").forEach((node) => node.classList.toggle("focused", node.dataset.pauseKey === at));
    this.syncSkipIntroFocusState();
  },

  /** Whether the pause screen took the key. */
  handlePauseDeckKey(event, mediaAction) {
    if (!this.isPauseDeckShown()) return false;
    if (!this.pauseDeckOpen) this.renderPauseDeck();
    if (mediaAction === "play" || mediaAction === "toggle") {
      this.pressPauseDeck("play");
      return true;
    }
    if (mediaAction) return false;
    const code = Number(event?.keyCode || 0);
    const at = this.pauseDeckAt;
    const way = WAYS[code];
    if (at === "bar" && (way === "left" || way === "right")) {
      this.focusPauseDeck("bar");
      this.beginSeekPreview(way === "left" ? -1 : 1, Boolean(event?.repeat), true);
      return true;
    }
    if (way) {
      if (this.seekPreviewSeconds != null) this.commitSeekPreview();
      this.focusPauseDeck(pauseStep(this.pauseDeckRows, at, way, this.isSkipIntroButtonFocusable()));
      return true;
    }
    // Skip, and subtitles (which can be held), are pressed the usual way.
    if (!isSelectKeyCode(code) || at === "skip" || at === "choice:subtitleDialog") return false;
    if (!event?.repeat) this.pressPauseDeck(at);
    return true;
  },

  pressPauseDeck(at) {
    if (at === "play" || at === "bar") {
      if (this.seekPreviewSeconds != null) this.commitSeekPreview();
      this.togglePause();
      // Also while a jump is still loading, when the film does not count as playing yet.
      this.setControlsVisible(false);
      this.suppressControlsForHiddenSeek();
      return;
    }
    if (at === "restart") {
      this.seekPlaybackSeconds(0);
      this.pressPauseDeck("play");
      return;
    }
    if (at === "back") {
      if (!this.navigateBackToStreamScreen()) Router.back();
      return;
    }
    if (at === "next") {
      this.performControlAction("playNextEpisode");
      return;
    }
    if (at.startsWith("thumb:")) {
      const thumb = at.slice("thumb:".length);
      void this.giveThumb(this.pauseDeckThumb?.thumb === thumb ? null : thumb);
      return;
    }
    this.performControlAction(at.slice("choice:".length));
  },

  /** The pointer of a Magic Remote. Null when it is not over the pause screen. */
  pauseKeyUnder(target) {
    return (this.pauseDeckOpen && target?.closest?.("[data-pause-key]")?.dataset.pauseKey) || null;
  },

  // Thumbs, kept by the shared code, which picks For you by them

  followThumb() {
    const id = String(this.params?.itemId || "").trim();
    if (!id || this.pauseDeckThumb?.id === id) return;
    this.stopFollowingThumb();
    const following = (this.pauseDeckThumb = { id, shown: false, thumb: null });
    void SharedCore.ready().then(
      (core) => {
        if (this.pauseDeckThumb !== following) return;
        this.stopThumb = core.thumb(id, ({ shown, thumb }) => {
          Object.assign(following, { shown, thumb });
          this.renderPauseDeck();
        });
      },
      () => null
    );
  },

  async giveThumb(thumb) {
    const { itemId, itemType, playerPosterUrl, poster } = this.params;
    const core = await SharedCore.ready();
    await core.giveThumb(String(itemId), String(itemType || "movie"), this.pauseDeckParts.name.textContent, playerPosterUrl || poster || null, thumb);
  },

  stopFollowingThumb() {
    this.stopThumb?.();
    this.stopThumb = null;
    this.pauseDeckThumb = null;
  }
};
