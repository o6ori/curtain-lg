import assert from "node:assert/strict";
import test from "node:test";
import { liveStallWatch, nextLiveLink } from "./liveLinks.js";

const run = (watch, from, to, tick) => {
  const said = [];
  for (let now = from; now <= to; now += 1000) said.push(watch({ now, url: "a", at: 5, shouldMove: true, hasAnotherLink: true, ...tick(now) }));
  return said;
};

test("a stream that stands still for 12 seconds has stalled when there is another link", () => {
  const said = run(liveStallWatch(), 0, 12000, () => ({}));
  assert.equal(said.indexOf("stalled"), 12);
});

test("the last link gets 30 seconds", () => {
  const said = run(liveStallWatch(), 0, 30000, () => ({ hasAnotherLink: false }));
  assert.equal(said.indexOf("stalled"), 30);
});

test("a paused stream does not stall", () => {
  assert.ok(!run(liveStallWatch(), 0, 60000, () => ({ shouldMove: false })).includes("stalled"));
});

test("two minutes of good playing make the other links worth trying again", () => {
  const said = run(liveStallWatch(), 0, 130000, (now) => ({ at: now }));
  assert.equal(said.indexOf("healthy"), 120);
});

test("the next link is the first that has not failed", () => {
  const links = [{ url: "a" }, { url: "b" }, { url: "c" }];
  assert.equal(nextLiveLink(links, "a", new Set(["b"])).url, "c");
  assert.equal(nextLiveLink(links, "c", new Set(["a", "b"])), null);
});
