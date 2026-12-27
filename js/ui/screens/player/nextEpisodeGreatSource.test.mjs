import assert from "node:assert/strict";
import test from "node:test";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const { createPlayerScreenMethods23 } = await import("./playerScreenMethods-23-maybe-autoplay-next-episode.js");
const { addonRepository } = await import("../../../data/repository/addonRepository.js");
const { useStreamRules } = await import("../../../core/streams/streamRanker.js");

const source = (addonName) => ({ id: addonName, addonName, url: `https://x/${addonName}` });
const settings = { streamAutoPlayMode: "QUALITY_RANK", streamAutoPlaySource: "ALL_SOURCES", streamAutoPlayTimeoutSeconds: 3, autoplayNextEpisode: true };

/** Resolves the next episode while one add-on has answered and another never does. */
async function choose({ great, ms, ...more }) {
  const installed = addonRepository.getInstalledAddons;
  addonRepository.getInstalledAddons = async () => [{ displayName: "Quick" }, { displayName: "Watched" }];
  useStreamRules((list) => ({ shown: list.map((_, at) => ({ at, also: [] })), hidden: [], pick: 0, great }));
  const screen = {
    ...createPlayerScreenMethods23(),
    params: { season: 1, episode: 1 },
    getCurrentStreamCandidate: () => more.watched || null,
    getStreamCandidateByUrl: () => null,
    resolveNextEpisodeInfo: () => null,
    getPlayableStreamsForVideo: (id, type, { onChunk }) => {
      onChunk([source("Quick")]);
      return new Promise(() => {});
    }
  };
  let timer;
  const none = new Promise((resolve) => (timer = setTimeout(resolve, ms, "still waiting")));
  try {
    const answer = await Promise.race([
      screen.resolveNextEpisodeStreamByAutoPlayPolicy({ videoId: "tt1:1:2", season: 1, episode: 2 }, "series", { ...settings, ...more.settings }),
      none
    ]);
    return answer?.selectedStream?.addonName || answer;
  } finally {
    clearTimeout(timer);
    useStreamRules(null);
    addonRepository.getInstalledAddons = installed;
  }
}

test("the next episode starts on a great source without the slow add-ons", async () => {
  assert.equal(await choose({ great: true, ms: 1500 }), "Quick");
});

test("a source that is only good waits for the other add-ons", async () => {
  assert.equal(await choose({ great: false, ms: 1500 }), "still waiting");
});

test("the add-on being watched is waited for", async () => {
  const watched = { addonName: "Watched", behaviorHints: { bingeGroup: "w|1080p" } };
  assert.equal(await choose({ great: true, ms: 1500, watched, settings: { streamAutoPlayPreferBingeGroupForNextEpisode: true } }), "still waiting");
});
