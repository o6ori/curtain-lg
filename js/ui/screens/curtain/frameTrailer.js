/**
 * The trailer in the big frame. It starts once a title has been left alone for a while, underneath the picture, and the
 * picture goes away when the video shows something. Any press takes it out again.
 */
import { applyTrailerLetterboxZoom } from "../../../core/media/trailerLetterbox.js";
import { withResolvedTrailerSource } from "../../../core/media/trailerApi.js";
import { attachTrailerVideoSource } from "../../../core/media/trailerVideoSource.js";
import { LayoutPreferences } from "../../../data/local/layoutPreferences.js";
import { applyTrailerAudioPreferences, resolveTrailerMetaWithTmdbFallback } from "../home/homeScreenHelpers-06-resolve-trailer-source.js";

// YouTube draws its title and buttons for the first seconds, whatever it is asked.
const CHROME_GONE_MS = 4500;
const NEVER_STARTED_MS = 20000;
const FADE_MS = 480;

const lookedUp = new Map();
const LOOKED_UP_MOST = 60;

function find(item) {
  const key = `${item.type}:${item.id}`;
  if (!lookedUp.has(key)) {
    const search = resolveTrailerMetaWithTmdbFallback(item, item.type)
      .then((source) => withResolvedTrailerSource(source, { title: item.title }))
      .catch(() => null);
    lookedUp.set(key, search);
    if (lookedUp.size > LOOKED_UP_MOST) lookedUp.delete(lookedUp.keys().next().value);
  }
  return lookedUp.get(key);
}

export class FrameTrailer {
  /** [layer] holds the video, [onShowing] is told when it can be seen and when it can't any more. */
  constructor(layer, onShowing) {
    this.layer = layer;
    this.onShowing = onShowing;
    this.turn = 0;
    this.video = null;
  }

  /** Starts the trailer of [item] after the delay set in Settings, unless [stop] comes first. */
  rest(item) {
    const key = item && `${item.type}:${item.id}`;
    // The page comes to rest again whenever a row grows; that neither restarts nor repeats a trailer.
    if (key === this.key) return;
    this.stop();
    this.key = key;
    const settings = LayoutPreferences.get();
    if (!settings.focusedPosterBackdropTrailerEnabled || !["movie", "series"].includes(item?.type)) return;
    const turn = this.turn;
    this.timer = setTimeout(async () => {
      const source = applyTrailerAudioPreferences(await find(item), settings);
      if (source && turn === this.turn) this.start(source, settings);
    }, Math.max(1, settings.focusedPosterBackdropExpandDelaySeconds) * 1000);
  }

  stop() {
    this.key = null;
    this.end();
  }

  end() {
    this.turn += 1;
    clearTimeout(this.timer);
    clearTimeout(this.revealing);
    this.revealing = null;
    const { video } = this;
    if (!video) return;
    this.video = null;
    this.onShowing(false);
    video.quiet();
    // Taking a YouTube page down costs a TV a good part of a second: not in the middle of a glide.
    setTimeout(() => video.remove(), FADE_MS + 120);
  }

  start(source, settings) {
    this.video = source.kind === "youtube" ? this.youtube(source, settings) : this.file(source);
    this.timer = setTimeout(() => this.end(), NEVER_STARTED_MS);
    this.layer.append(this.video.node);
  }

  reveal(video, after) {
    if (this.video !== video || this.revealing) return;
    clearTimeout(this.timer);
    this.revealing = setTimeout(() => {
      this.onShowing(true);
      video.sound();
    }, after);
  }

  youtube(source, settings) {
    const node = document.createElement("iframe");
    node.src = source.embedUrl;
    node.allow = "autoplay; encrypted-media";
    node.referrerPolicy = "strict-origin-when-cross-origin";
    node.tabIndex = -1;
    node.setAttribute("aria-hidden", "true");
    const say = (command, payload = {}) =>
      node.contentWindow?.postMessage({ source: "nuvio-detail-trailer", type: "command", command, payload }, "*");
    const hear = ({ source: from, data }) => {
      if (from !== node.contentWindow || data?.source !== "nuvio-youtube-proxy" || this.video !== video) return;
      const refused = data.type === "error";
      if (refused && source.candidates?.length) return this.next(source, settings);
      if (refused || data.type === "ended") return this.end();
      if (data.type === "firstFrame" || (data.state?.currentTime > 0 && data.state.paused === false)) this.reveal(video, CHROME_GONE_MS);
      const time = Number(data.state?.currentTime) || 0;
      // The page plays a trailer in a loop; once is enough here.
      if (time + 1 < video.time) return this.end();
      video.time = Math.max(video.time, time);
    };
    // A page inside the page would keep the remote's presses to itself.
    const keepKeys = () => setTimeout(() => document.activeElement === node && node.blur(), 0);
    const video = {
      node,
      time: 0,
      sound: () => source.muted === false && say("setMuted", { muted: false }),
      quiet: () => {
        say("setMuted", { muted: true });
        say("pause");
      },
      remove: () => {
        window.removeEventListener("message", hear);
        window.removeEventListener("blur", keepKeys);
        node.remove();
      }
    };
    window.addEventListener("message", hear);
    window.addEventListener("blur", keepKeys);
    void applyTrailerLetterboxZoom(node, source.ytId, { video: null });
    return video;
  }

  next(source, settings) {
    const [ytId, ...candidates] = source.candidates;
    this.end();
    const following = applyTrailerAudioPreferences({ kind: "youtube", ytId, candidates }, settings);
    if (following) this.start(following, settings);
  }

  file(source) {
    const node = document.createElement("video");
    node.muted = true;
    node.autoplay = true;
    const video = {
      node,
      sound: () => {
        node.muted = source.muted !== false;
      },
      quiet: () => node.pause(),
      remove: () => {
        node.removeAttribute("src");
        node.load();
        node.remove();
      }
    };
    node.addEventListener("playing", () => this.reveal(video, 0));
    node.addEventListener("ended", () => this.video === video && this.end());
    node.addEventListener("error", () => this.video === video && this.end());
    attachTrailerVideoSource(node, source.url);
    return video;
  }
}
