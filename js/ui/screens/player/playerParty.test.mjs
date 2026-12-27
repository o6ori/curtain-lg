import assert from "node:assert/strict";
import test from "node:test";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document ||= { visibilityState: "visible", addEventListener() {}, getElementById: () => null };

const { createPlayerPartyMethods } = await import("./playerParty.js");
const { fileOf } = await import("../../../core/party/curtainParty.js");
const { PlayerController } = await import("../../../core/player/playerController.js");

const player = (more = {}) => ({
  ...createPlayerPartyMethods(),
  params: { itemId: "tt1", itemType: "movie", itemTitle: "A film" },
  getPlaybackCurrentSeconds: () => 61.2345,
  getPlaybackDurationSeconds: () => 5400,
  getPlaybackControlPaused: () => false,
  hasPresentedPlaybackFrame: true,
  startupAudioPreferenceApplied: true,
  isLivePlayback: () => false,
  isExternalFrameMode: () => false,
  renderControlButtons() {},
  ...more
});

test("the party sees where the player is, in milliseconds, and that it waits before its first picture", () => {
  assert.equal(player().partyPlayer().position(), 61235);
  assert.equal(player().partyPlayer().duration(), 5400000);
  assert.equal(player({ getPlaybackCurrentSeconds: () => NaN }).partyPlayer().position(), 0);
  assert.equal(player().partyPlayer().buffering(), false);
  assert.equal(player({ hasPresentedPlaybackFrame: false }).partyPlayer().buffering(), true);
  assert.equal(player({ bufferingActive: true }).partyPlayer().buffering(), true);
});

test("only a jump somebody here makes is told to the party", () => {
  const noted = [];
  const screen = player({ seekPlaybackSeconds(seconds) { this.notePartySeek(); noted.push([seconds, this.partySeeking]); } });
  screen.partyPlayer().seek(90500);
  assert.deepEqual(noted, [[90.5, true]]);
  assert.equal(screen.partySeeking, false);
});

test("a TV that refuses a small change of speed is kept in time by jumps", async () => {
  const before = [PlayerController.setPlaybackRate, PlayerController.getSupportedPlaybackRates];
  PlayerController.getSupportedPlaybackRates = () => [0.5, 1, 1.5];
  PlayerController.setPlaybackRate = async () => false;
  const screen = player();
  const party = screen.partyPlayer();
  assert.equal(party.speedAllowed(), true);
  party.speed(1.03);
  await new Promise((done) => setTimeout(done));
  assert.equal(party.speedAllowed(), false);
  [PlayerController.setPlaybackRate, PlayerController.getSupportedPlaybackRates] = before;
});

test("live channels and pages of others can't be watched together", () => {
  assert.equal(player().canUseParty(), true);
  assert.equal(player({ isLivePlayback: () => true }).canUseParty(), false);
  assert.equal(player({ isExternalFrameMode: () => true }).canUseParty(), false);
  assert.equal(player({ params: {} }).canUseParty(), false);
});

test("a source tells its file, also when only its raw answer has it, and a file from this TV has no link", () => {
  assert.deepEqual(fileOf({ raw: { infoHash: "ab", fileIdx: 0, behaviorHints: { filename: "a.mkv", videoSize: 12 } } }), { infoHash: "ab", fileIdx: 0, filename: "a.mkv", size: 12, videoHash: null });
  assert.deepEqual(fileOf(null), { infoHash: null, fileIdx: null, filename: null, size: null, videoHash: null });
  const source = { url: "http://127.0.0.1:11470/x", engineFs: true };
  const media = player({ params: { itemId: "tt2", itemType: "show", videoId: "tt2:1:2", season: "1", episode: 2 }, getCurrentStreamCandidate: () => source, activePlaybackUrl: source.url }).partyMedia();
  assert.equal(media.url, null);
  assert.deepEqual([media.contentType, media.season, media.episode, media.file.durationMs], ["series", 1, 2, 5400000]);
});
