import assert from "node:assert/strict";
import { test } from "node:test";
import { dayWord, gameLine, startText } from "./sportsWords.js";

const now = new Date(2026, 11, 27, 12).getTime();
const words = { t: (key, params) => [key, ...(params || [])].join(" "), locale: "en-US", now };
const HOUR = 3_600_000;

test("today says only the time, another day also the day", () => {
  assert.match(startText(now + 3 * HOUR, words), /^3:00\sPM$/);
  assert.match(startText(now + 25 * HOUR, words), /^Mon, Dec 28, 1:00\sPM$/);
  assert.equal(startText(null, words), "");
});

test("the day in a word", () => {
  assert.equal(dayWord(now + HOUR, words), "sports_today");
  assert.equal(dayWord(now + 24 * HOUR, words), "sports_tomorrow");
  assert.equal(dayWord(now + 48 * HOUR, words), "Tue");
});

test("how far along a game is", () => {
  const on = { phase: "ON", competition: "nfl", minute: null, period: 2 };
  assert.equal(gameLine(on, words), "sports_quarter_2");
  assert.equal(gameLine({ ...on, period: 5 }, words), "sports_overtime");
  assert.equal(gameLine({ ...on, competition: "ncaab" }, words), "sports_half_2");
  assert.equal(gameLine({ ...on, period: null }, words), "sports_live_mark");
});

test("a hidden score hides the minute too", () => {
  const on = { phase: "ON", competition: "soccer-mls", minute: 67, period: null };
  assert.equal(gameLine(on, words), "sports_minute 67");
  assert.equal(gameLine(on, words, true), "sports_live_mark");
});
