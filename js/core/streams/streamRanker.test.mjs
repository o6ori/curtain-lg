import assert from "node:assert/strict";
import test from "node:test";
import { lastListStartsGreat, pickStream, rankStreams, titleOfScreen, useStreamRules } from "./streamRanker.js";
import { selectAutoPlayStream } from "./streamAutoPlaySelector.js";
import { orderStreamsByAddonOrder } from "./streamOrdering.js";

const streams = ["a", "b", "c", "d"].map((name) => ({ name, addonName: name, url: `https://x/${name}` }));
const names = (list) => list.map((stream) => stream.name).join("");
const answer = { shown: [{ at: 2, also: [3] }, { at: 1, also: [] }], hidden: [{ at: 0 }], pick: 2 };

test("without the rules the screens keep to add-on order and play the first source", () => {
  useStreamRules(null);
  assert.equal(rankStreams(streams, {}), null);
  assert.equal(pickStream(streams, {}, {}), undefined);
  assert.equal(names(orderStreamsByAddonOrder(streams, [], { title: {} })), "abcd");
  assert.equal(selectAutoPlayStream(streams, { mode: "QUALITY_RANK" }).name, "a");
});

test("the rules order the list: best, the same from other add-ons, then hidden; nothing is lost", () => {
  let asked = 0;
  useStreamRules(() => {
    asked += 1;
    return answer;
  });
  const ordered = rankStreams(streams, { type: "movie" });
  assert.equal(names(ordered), "cbda");
  assert.equal(names(rankStreams(ordered, { type: "movie" })), "cbda");
  assert.equal(asked, 1);
  rankStreams([...streams, { name: "e" }], { type: "movie" });
  assert.equal(asked, 2);
});

test("best quality plays what the rules pick among playable sources, also nothing", () => {
  let question;
  useStreamRules((list, title, given) => {
    question = { ...given, title, names: names(list) };
    return { shown: [], hidden: [], pick: 1 };
  });
  const list = [{ ...streams[0], debridCacheStatus: { state: "CHECKING" } }, ...streams.slice(1)];
  const picked = selectAutoPlayStream(list, { mode: "QUALITY_RANK", purpose: "FALLBACK", title: { type: "series" }, installedAddonNames: ["b", "c"] });
  assert.equal(picked.name, "c");
  assert.deepEqual(question, { purpose: "FALLBACK", installed: ["b", "c"], bingeGroup: null, title: { type: "series" }, names: "bcd" });
  useStreamRules(() => ({ shown: [], hidden: [], pick: null }));
  assert.equal(selectAutoPlayStream(streams, { mode: "QUALITY_RANK" }), null);
  useStreamRules(() => {
    throw new Error("broken");
  });
  assert.equal(selectAutoPlayStream(streams, { mode: "QUALITY_RANK" }).name, "a");
  useStreamRules(null);
});

test("a title is described from the screen, or from the next episode", () => {
  const params = { itemId: "tt1", itemType: "series", season: "1", episode: 2, videoId: "tt1:1:2", genres: ["Drama"] };
  assert.deepEqual(titleOfScreen(params), { type: "series", contentId: "tt1", videoId: "tt1:1:2", season: 1, episode: 2, genres: ["Drama"], language: null, minutes: null });
  assert.equal(titleOfScreen(params, { season: 1, episode: 3, videoId: "tt1:1:3" }).videoId, "tt1:1:3");
});

test("before the wait is over only a source the rules call great plays, and only in best quality", () => {
  useStreamRules(() => ({ ...answer, great: true }));
  rankStreams(streams, { type: "movie" });
  assert.equal(lastListStartsGreat(), true);
  assert.equal(selectAutoPlayStream(streams, { mode: "QUALITY_RANK", greatOnly: true }).name, "c");
  assert.equal(selectAutoPlayStream(streams, { mode: "FIRST_STREAM", greatOnly: true }), null);
  useStreamRules(() => ({ ...answer, great: false }));
  rankStreams(streams, { type: "movie" });
  assert.equal(lastListStartsGreat(), false);
  assert.equal(selectAutoPlayStream(streams, { mode: "QUALITY_RANK", greatOnly: true }), null);
  useStreamRules(null);
  assert.equal(selectAutoPlayStream(streams, { mode: "QUALITY_RANK", greatOnly: true }), null);
});
