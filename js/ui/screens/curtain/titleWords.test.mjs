import assert from "node:assert/strict";
import test from "node:test";
import { formatRuntimeText } from "./titleTimes.js";
import { titleWords } from "./titleWords.js";

test("lengths are written alike, whatever the add-on sends", () => {
  assert.deepEqual(["95 min", "95", 120, "1h 35m", "1h35min", "2h", "", null, "0", "about an hour"].map(formatRuntimeText), [
    "1h 35m", "1h 35m", "2h", "1h 35m", "1h 35m", "2h", "", "", "", "about an hour"
  ]);
});

test("a title's words leave out what isn't known", () => {
  const film = titleWords({ type: "movie", genres: ["Horror"], runtime: "109 min", released: "2026-10-19T00:00:00.000Z", imdbRating: "7.4", description: " About. " });
  assert.equal(film.facts.length, 4);
  assert.match(film.facts[3], /2026/);
  assert.equal(film.imdb, "7.4");
  assert.equal(film.about, "About.");
  const show = titleWords({ type: "series", releaseInfo: "2021-", released: "2021-03-25", status: "Ongoing", ageRating: "TV-MA" });
  assert.equal(show.facts[show.facts.length - 1], "2021");
  assert.deepEqual(show.badges, ["TV-MA", "ONGOING"]);
  assert.equal(show.imdb, "");
});
