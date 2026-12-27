import { normalizeKeyEvent, isBackEvent } from "../sharedKeys.js";
import { WebOSPlayerExtensions } from "../webos/webosPlayerExtensions.js";

export const webosAdapter = {
  name: "webos",

  /** With [ask] the TV's own way out: LG's question from webOS 6 on, its home screen before that. */
  exitApp({ ask = false } = {}) {
    const system = globalThis.webOSSystem || globalThis.PalmSystem;
    if (ask && typeof system?.platformBack === "function") {
      system.platformBack();
    } else if (typeof system?.close === "function") {
      system.close();
    } else {
      globalThis.close?.();
    }
  },

  isBackEvent(event) {
    return isBackEvent(event, [461, 10009, 27, 8]);
  },

  normalizeKey(event) {
    return normalizeKeyEvent(event, [461, 10009, 27, 8]);
  },

  getDeviceLabel() {
    return "webOS TV";
  },

  getCapabilities() {
    return {
      hlsJs: Boolean(globalThis.Hls?.isSupported?.()),
      dashJs: Boolean(globalThis.dashjs?.MediaPlayer),
      nativeVideo: true,
      webosAvplay: false,
      tizenAvplay: false
    };
  },

  prepareVideoElement(videoElement) {
    WebOSPlayerExtensions.apply(videoElement);
  }
};
