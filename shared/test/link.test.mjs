import assert from "node:assert/strict";
import test from "node:test";
import { start } from "./start.mjs";

test("a pasted link is an add-on, a video or a problem", () => {
  const { core } = start();
  assert.equal(core.link("stremio://addons.example/x/manifest.json").addon, "https://addons.example/x");
  assert.equal(core.link("https://addons.example/configure").addon, "https://addons.example");
  const video = core.link("https://files.example/a/My.Holiday_2024.mp4?t=1");
  assert.deepEqual([video.video, video.title], ["https://files.example/a/My.Holiday_2024.mp4?t=1", "My Holiday 2024"]);
  assert.equal(core.link("magnet:?xt=urn:btih:abc").problem, "TORRENT");
  assert.equal(core.link("hello").problem, "NOT_A_LINK");
});
