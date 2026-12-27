import test from "node:test";
import assert from "node:assert/strict";
import { start } from "./start.mjs";

const GB = 1024 ** 3;
const stream = (filename, gb, more = {}) => ({
  name: "Addon", title: filename, url: `https://files.example/${encodeURIComponent(filename)}`, addonName: "Addon",
  behaviorHints: { filename, videoSize: Math.round(gb * GB) }, ...more
});
const FILES = [
  stream("Film.2024.720p.WEB-DL.AAC2.0.H.264-GRP.mkv", 2),
  stream("Film.2024.2160p.UHD.BluRay.REMUX.DV.HDR.HEVC.TrueHD.7.1.Atmos-FraMeSToR.mkv", 70),
  stream("Film.2024.1080p.WEB-DL.DDP5.1.H.264-FLUX.mkv", 7),
  stream("Film.2024.2160p.WEB-DL.DV.HDR.DDP5.1.Atmos.H.265-FLUX.mkv", 18),
  stream("Film.2024.HDCAM.x264-JUNK.mkv", 2),
  stream("Film.2024.2160p.WEB-DL.AV1.DDP5.1-GRP.mkv", 12)
];
const FILM = { type: "movie", contentId: "tt1", videoId: "tt1", minutes: 120, language: "en", genres: ["Drama"] };
const TV = { dolbyVision: true, hdr10: true, hlg: true, codecs: { HEVC: "PLAYS", AVC: "PLAYS", AV1: "FAILS" }, dd: true, ddp: true, trueHd: false, dts: false, channels: 6 };

test("Recommended puts the best that this TV and connection play first", async () => {
  const { core } = start();
  core.setTv({ ...TV, mbps: 60 });
  assert.equal(await core.style(), "RECOMMENDED");
  const found = await core.sources(FILES, FILM, { purpose: "AUTO_PLAY" });
  assert.deepEqual(core.sourcesNow(FILES, FILM, { purpose: "AUTO_PLAY" }), found);
  assert.equal(found.pick, 3, "the 4K web copy: the remux needs more than the connection gives");
  assert.equal(found.shown[0].at, 3);
  const all = [...found.shown, ...found.hidden].map((one) => one.at).sort();
  assert.deepEqual(all, [0, 1, 2, 3, 4, 5], "every source is somewhere");
  assert.ok(found.hidden.some((one) => one.at === 5 && one.reasons.some((why) => why.kind === "FAILS_ON_THIS_TV")), "AV1 on a TV without it");
  assert.ok(!found.shown.slice(0, 3).some((one) => one.at === 4), "a cinema recording is never near the top");

  const next = await core.sources(FILES, FILM, { purpose: "FALLBACK", tried: [3] });
  assert.notEqual(next.pick, 3);
  assert.ok(next.pick != null);
});

test("another style, a pinned source and the choice by hand are kept", async () => {
  const { core, kept } = start();
  core.setTv(TV);
  await core.setStyle("HD_1080");
  const hd = await core.sources(FILES, FILM, { purpose: "AUTO_PLAY" });
  assert.equal(hd.style, "HD_1080");
  assert.equal(hd.pick, 2);

  const again = start({ saved: kept });
  again.core.setTv(TV);
  assert.equal(await again.core.style(), "HD_1080");
  await again.core.pinSource(FILM, "Addon", "GRP", 720);
  const pinned = await again.core.sources(FILES, FILM, { purpose: "AUTO_PLAY" });
  assert.equal(pinned.pick, 0);
  assert.equal(pinned.why[0].kind, "PINNED");
  await again.core.pinSource(FILM, null);
  assert.equal((await again.core.sources(FILES, FILM, { purpose: "AUTO_PLAY" })).pick, 2);

  again.core.setPlayer({ mode: "MANUAL" });
  assert.equal((await again.core.sources(FILES, FILM, { purpose: "AUTO_PLAY" })).pick, null, "by hand: nothing plays by itself");
});

test("500 sources are ordered fast", async () => {
  const { core } = start();
  core.setTv(TV);
  const many = Array.from({ length: 500 }, (_, i) => stream(FILES[i % 6].title.replace("Film", `Film.${i}`), 1 + (i % 60)));
  await core.sources(many.slice(0, 50), FILM, { purpose: "AUTO_PLAY" });
  const before = performance.now();
  await core.sources(many, FILM, { purpose: "AUTO_PLAY" });
  const took = performance.now() - before;
  console.log(`500 sources: ${Math.round(took)} ms`);
  assert.ok(took < 1500, `${took} ms`);
});
