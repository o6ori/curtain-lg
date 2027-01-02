import assert from "node:assert/strict";
import test from "node:test";
import { titleCase } from "./titleCase.js";

test("every main word of a row's title has a capital, small words only at its ends", () => {
  for (const [from, to] of [
    ["New for you", "New for You"],
    ["Popular movies", "Popular Movies"],
    ["because you watched the office", "Because You Watched the Office"],
    ["feel-good films", "Feel-Good Films"],
    ["Top rated shows · Movies", "Top Rated Shows · Movies"],
    ["a night in", "A Night In"],
    ["Mystery: the long ones", "Mystery: The Long Ones"],
    ["don't miss", "Don't Miss"],
    ["under 90 minutes", "Under 90 Minutes"],
    ["TV on HBO", "TV on HBO"],
    ["iPhone films", "iPhone Films"],
    ["Top 10 in the US", "Top 10 in the US"],
    ["", ""]
  ])
    assert.equal(titleCase(from, "en-US"), to);
});

test("other languages keep their own way", () => {
  assert.equal(titleCase("Neu für dich", "de"), "Neu für dich");
  assert.equal(titleCase("nouveautés pour vous", "fr-FR"), "nouveautés pour vous");
});

test("small words inside a hyphenated word stay small", () => {
  assert.equal(titleCase("edge-of-seat thrillers"), "Edge-of-Seat Thrillers");
});
