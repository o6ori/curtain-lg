import assert from "node:assert/strict";
import { test } from "node:test";
import { lineAfter, scrollFor, sportsLines } from "./sportsLines.js";

const page = (more) => ({ problem: null, notPlaying: null, featured: [{}], rows: [{ key: "live" }, { key: "games:nfl" }], hint: "hint", after: [], sports: ["nba"], ...more });
const keys = (lines) => lines.map(({ key }) => key);

test("the large game stands on top of the rows, and nothing overlaps", () => {
  const lines = sportsLines(page());
  assert.deepEqual(keys(lines), ["chips", "large", "row:live", "row:games:nfl", "hint"]);
  lines.slice(1).forEach((line, at) => assert.ok(line.top >= lines[at].top + lines[at].height));
});

test("why there are no games is said on top, but below the games when there are some", () => {
  assert.equal(keys(sportsLines(page({ problem: "why", sports: [] })))[1], "problem");
  assert.equal(keys(sportsLines(page({ problem: "why" }))).pop(), "problem");
});

test("the remote passes over words", () => {
  const lines = sportsLines(page({ notPlaying: "nothing" }));
  assert.equal(lineAfter(lines, "chips", 1).key, "large");
  assert.equal(lineAfter(lines, "row:games:nfl", 1), null);
  assert.equal(lineAfter(lines, "chips", -1), null);
});

test("the page stays at its top for the first line and never moves past its end", () => {
  const lines = sportsLines(page());
  assert.equal(scrollFor(lines, "large", 930), 0);
  const last = lines[lines.length - 1];
  assert.ok(scrollFor(lines, "row:games:nfl", 930) <= last.top + last.height + 48 - 930);
  assert.equal(scrollFor(lines, "row:games:nfl", 5000), 0);
});

test("without anything on, the page says so", () => {
  assert.deepEqual(keys(sportsLines(page({ featured: [], rows: [] }))), ["chips", "empty"]);
});
