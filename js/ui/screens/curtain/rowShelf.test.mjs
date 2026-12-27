import assert from "node:assert/strict";
import test from "node:test";
import { RowShelf, withTypesOnSharedTitles } from "./rowShelf.js";
import { continueItemOf, itemOf } from "./titleItems.js";

const settle = () => new Promise((done) => setTimeout(done, 5));
const film = (id) => itemOf({ id, type: "movie", name: id });

test("rows are read when needed, three at a time, and once", async () => {
  let running = 0;
  let most = 0;
  const asked = [];
  const shelf = new RowShelf({
    changed: () => {},
    read: async (row) => {
      asked.push(row.key);
      most = Math.max(most, ++running);
      await settle();
      running -= 1;
      return { items: [film(row.key)] };
    }
  });
  shelf.set(["a", "b", "c", "d", "e"].map((key) => ({ key, title: key })));
  shelf.need(["a", "b", "c", "d"]);
  shelf.need(["a", "d"]);
  await settle();
  await settle();
  await settle();
  assert.deepEqual(asked, ["a", "b", "c", "d"]);
  assert.equal(most, 3);
  shelf.set([{ key: "d", title: "D" }, { key: "a", title: "a" }]);
  assert.deepEqual(shelf.all().map((row) => [row.title, row.items.length]), [["D", 1], ["a", 1]]);
});

test("more titles go to the end without repeats, and a page of repeats is the last", async () => {
  const pages = { 0: [film("1"), film("2")], 2: [film("2"), film("3")], 4: [film("3")] };
  const shelf = new RowShelf({ changed: () => {}, read: async (row, skip) => ({ items: pages[skip], hasMore: true, nextSkip: skip + 2 }) });
  shelf.set([{ key: "a", title: "a" }]);
  shelf.need(["a"]);
  await settle();
  shelf.more("a");
  await settle();
  assert.deepEqual(shelf.all()[0].items.map((item) => item.id), ["1", "2", "3"]);
  shelf.more("a");
  await settle();
  assert.equal(shelf.all()[0].hasMore, false);
});

test("a row that failed is tried again only after a while", async () => {
  let time = 0;
  let tries = 0;
  const shelf = new RowShelf({ changed: () => {}, now: () => time, read: async () => { tries += 1; throw new Error("down"); } });
  shelf.set([{ key: "a", title: "a" }]);
  shelf.need(["a"]);
  await settle();
  shelf.need(["a"]);
  await settle();
  assert.equal(tries, 1);
  time = 61_000;
  shelf.need(["a"]);
  await settle();
  assert.equal(tries, 2);
});

test("rows named alike say their kind", () => {
  const rows = withTypesOnSharedTitles([{ title: "Popular", type: "movie" }, { title: "popular", type: "series" }, { title: "New", type: "movie" }], "Movies", "Shows");
  assert.deepEqual(rows.map((row) => row.title), ["Popular · Movies", "popular · Shows", "New"]);
  assert.equal(rows[0].titleOnItsPage, "Popular");
});

test("what was half watched says where it stands", () => {
  const item = continueItemOf({ contentId: "tt1", contentType: "series", title: "Show", season: 1, episode: 3, episodeTitle: "Three", positionMs: 30, durationMs: 60 }, "Next");
  assert.equal(item.episodeLine, "S1 E3  •  Three");
  assert.equal(item.progress, 0.5);
  assert.equal(continueItemOf({ contentId: "tt1", isNextUp: true, season: 1, episode: 4 }, "Next").label, "Next");
});
