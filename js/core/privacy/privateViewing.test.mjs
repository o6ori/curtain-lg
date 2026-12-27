import assert from "node:assert/strict";
import test from "node:test";

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key)
};

const { PrivateViewing } = await import("./privateViewing.js");
const { ProfileManager } = await import("../profile/profileManager.js");
const { SearchHistoryStore } = await import("../../data/local/searchHistoryStore.js");
const { TrackingScrobbleService } = await import("../../data/repository/trackingScrobbleService.js");
const { TraktScrobbleService } = await import("../../data/repository/traktScrobbleService.js");
const { AniListScrobbleService, AniListService } = await import("../../data/repository/aniListService.js");
const { createPlayerControllerMethods20 } = await import("../player/playerControllerMethods-20-flush-progress.js");

const film = (progressPercent) => ({ contentId: "tt1", contentType: "movie", progressPercent });

test("private viewing is one profile's own, and says nothing to a tracker, the search history or the place to resume", async (t) => {
  let active = "1";
  t.mock.method(ProfileManager, "getActiveProfileId", () => active);
  const calls = [];
  t.mock.method(TraktScrobbleService, "isEnabled", () => true);
  ["start", "pause", "stop"].forEach((action) => t.mock.method(TraktScrobbleService, action, () => calls.push(action)));

  PrivateViewing.set(true);
  assert.equal(TrackingScrobbleService.isEnabled(), false);
  TrackingScrobbleService.start(film(1));
  TrackingScrobbleService.stop(film(95));
  TrackingScrobbleService.stopInBackground(film(95));
  assert.deepEqual(calls, []);
  const before = JSON.stringify([...storage]);
  SearchHistoryStore.save("harbor lights");
  assert.equal(await createPlayerControllerMethods20().flushProgress.call({}, 60_000, 100_000), false);
  assert.equal(JSON.stringify([...storage]), before);

  active = "2";
  assert.equal(PrivateViewing.now(), false);
  TrackingScrobbleService.start(film(1));
  assert.deepEqual(calls, ["start"]);
  active = "1";
  assert.equal(PrivateViewing.now(), true);
  PrivateViewing.set(false);
  assert.equal(PrivateViewing.now(), false);
});

test("AniList hears only the end of what was watched", (t) => {
  const told = [];
  t.mock.method(AniListService, "watched", async (items) => told.push(items[0].progressPercent));
  AniListScrobbleService.start(film(90));
  AniListScrobbleService.pause(film(90));
  AniListScrobbleService.stop(film(79));
  AniListScrobbleService.stop({ ...film(99), isLive: true });
  AniListScrobbleService.stop(film(80));
  AniListScrobbleService.stop({ ...film(75), contentEndPercent: 74 });
  assert.deepEqual(told, [80, 75]);
});
