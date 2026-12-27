/** Going on with a live game when its link stops, as on the Fire TV (PlayerRuntimeControllerLive.kt). */
const LIMIT_MS = 12000;
const LAST_LINK_LIMIT_MS = 30000;
const SHORT_STOP_MS = 3000;
const HEALTHY_MS = 120000;

/** Tells when a live stream has stood still for too long. A stream without another link to go to gets more time. */
export function liveStallWatch() {
  let watched = null;
  let position = null;
  let movedAt = 0;
  let goodSince = 0;
  return ({ now, url, at, shouldMove, hasAnotherLink }) => {
    if (url !== watched) {
      watched = url;
      goodSince = movedAt = now;
      position = at;
      return "fine";
    }
    if (!shouldMove || at !== position) {
      position = at;
      movedAt = now;
      return shouldMove && now - goodSince >= HEALTHY_MS ? "healthy" : "fine";
    }
    const stood = now - movedAt;
    if (stood >= SHORT_STOP_MS) goodSince = now;
    if (stood < (hasAnotherLink ? LIMIT_MS : LAST_LINK_LIMIT_MS)) return "fine";
    movedAt = now;
    return "stalled";
  };
}

/** The first link that has not failed yet. */
export const nextLiveLink = (links, current, failed) => links.find(({ url }) => url !== current && !failed.has(url)) || null;
