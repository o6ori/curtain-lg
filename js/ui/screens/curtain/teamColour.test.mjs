import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_TEAM_COLOUR, teamColour } from "./teamColour.js";

const pixels = (...parts) => Uint8ClampedArray.from(parts.flatMap(([colour, count]) => Array.from({ length: count }, () => colour).flat()));

test("the strongest hue of a badge counts, not its white, black or clear parts", () => {
  const [r, g, b] = teamColour(pixels([[255, 255, 255, 255], 50], [[0, 0, 0, 255], 50], [[200, 16, 46, 255], 20], [[20, 60, 200, 0], 90])).match(/\d+/g).map(Number);
  assert.ok(r > 3 * g && r > 3 * b, `${r} ${g} ${b}`);
});

test("a bright badge is darkened until white words can be read on it", () => {
  const [r, g] = teamColour(pixels([[255, 199, 44, 255], 30])).match(/\d+/g).map(Number);
  assert.ok(r < 130 && g < 110, `${r} ${g}`);
});

test("a black and white badge has no colour", () => {
  assert.equal(teamColour(pixels([[0, 0, 0, 255], 9], [[255, 255, 255, 255], 9])), NO_TEAM_COLOUR);
});
