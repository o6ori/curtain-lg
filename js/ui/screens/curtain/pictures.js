/** Pictures in the size they are drawn in, loaded and unpacked before they are shown. */

import { drawServiceArt, isServiceArt } from "./serviceArt.js";

const TMDB = /^(https?:\/\/image\.tmdb\.org\/t\/p\/)(?:w\d+|original)(\/.+)$/i;

export const posterAddress = (url) => String(url || "").replace(TMDB, "$1w342$2");
export const wideAddress = (url) => String(url || "").replace(TMDB, "$1w1280$2");
/** The spotlight's box is much wider than high, and TMDB cuts pictures to just that. */
export const spotAddress = (url) => String(url || "").replace(TMDB, "$1w1920_and_h800_multi_faces$2");
/** For a wide card. */
export const wideCardAddress = (url) => String(url || "").replace(TMDB, "$1w780$2");
export const logoAddress = (url) => String(url || "").replace(TMDB, "$1w500$2");

/** For a style; empty for what isn't a picture on the network. */
export const cssPicture = (url) => (/^(https?:|data:image\/(jpeg|png);base64,)/i.test(url) ? `url("${url.replace(/["\\\n]/g, encodeURIComponent)}")` : "");

/** Resolves with an image that can be shown without a wait, or null. */
export function loadPicture(url) {
  if (!url) return Promise.resolve(null);
  if (isServiceArt(url)) return drawServiceArt(url, loadPicture).catch(() => null);
  const image = new Image();
  image.src = url;
  const ready = image.decode
    ? image.decode()
    : new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });
  return ready.then(
    () => image,
    // An SVG or an odd file can refuse decode() and still be drawn.
    () => (image.complete && image.naturalWidth ? image : null)
  );
}
