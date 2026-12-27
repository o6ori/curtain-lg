import assert from "node:assert/strict";
import test from "node:test";
import { serviceRows } from "./serviceRows.js";

const filters = { watchRegion: "US", withWatchProviders: "8" };
const source = (mediaType) => ({ sourceType: "DISCOVER", mediaType, sortBy: "popularity.desc", filters });
const words = (_key, fallback) => fallback;

test("a service has six rows, each asking for its own service and country", () => {
  const rows = serviceRows({ sources: [source("TV"), source("MOVIE")] }, "2026-12-27", words);
  assert.deepEqual(
    rows.map(({ title, type }) => [title, type]),
    [
      ["Popular shows", "series"],
      ["Popular movies", "movie"],
      ["New shows", "series"],
      ["New movies", "movie"],
      ["Top rated shows", "series"],
      ["Top rated movies", "movie"]
    ]
  );
  for (const row of rows) assert.equal(row.source.filters.withWatchProviders, "8");
  assert.deepEqual(rows[0].source, source("TV"));
  assert.deepEqual(rows[3].source, { ...source("MOVIE"), sortBy: "primary_release_date.desc", filters: { ...filters, voteCountGte: 20, releaseDateLte: "2026-12-27" } });
  assert.equal(rows[4].source.filters.voteCountGte, 300);
});

test("a service with films alone has no rows of shows", () => {
  assert.deepEqual(serviceRows({ sources: [source("MOVIE")] }, "2026-12-27", words).map((row) => row.type), ["movie", "movie", "movie"]);
});
