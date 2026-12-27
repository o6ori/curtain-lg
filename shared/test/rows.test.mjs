import test from "node:test";
import assert from "node:assert/strict";
import { start, STARTER, until } from "./start.mjs";

test("the starter add-on alone gives Top 10 and genre rows; a TMDB key brings services", async () => {
  const { core, kept } = start();
  let home = null;
  const stop = core.rows([], [], (now) => { home = now; });
  core.setAddons([{ url: "https://starter.example", manifest: STARTER, enabled: true }]);
  await until(() => home?.addons.length);
  assert.ok(home.order.length > 5, "genre rows");
  const top = await core.row(home.addons[0].id, home.addons[0].catalogs[0].id, "movie", 0);
  assert.equal(top.items.length, 10);
  assert.equal(core.saveTmdbKey("no key"), false);
  assert.equal(core.saveTmdbKey("0123456789ABCDEF0123456789abcdef "), true);
  await until(() => home.collections.length);
  assert.ok(home.collections.some((one) => home.order.includes(`collection_${one.id}`)));
  assert.ok(Object.keys(kept).length);
  stop();
});

const seen = (type, id, at = 1) => ({ contentId: `tt${id}`, contentType: type, title: `${type} ${id}`, watchedAt: Date.now() - at * 86_400_000, season: type === "series" ? 1 : null, episode: type === "series" ? 1 : null });

test("what was watched gives picks and mood rows, and each page its own rows", async () => {
  const { core } = start();
  let home = null;
  core.saveTmdbKey("0123456789abcdef0123456789abcdef");
  core.setAddons([{ url: "https://starter.example", manifest: STARTER, enabled: true }]);
  core.setWatched([101, 103, 105, 107, 109].map((id, i) => seen("movie", id, i + 1)).concat([102, 104, 106, 108].map((id, i) => seen("series", id, i + 2))));
  core.setProgress([]);
  core.setLibrary([]);
  core.rows([], [], (now) => { home = now; });
  await until(() => home?.order.some((key) => key.includes("mood")), 30000);
  const all = home.addons.flatMap((addon) => addon.catalogs.map((catalog) => ({ addon, catalog, key: `${addon.id}|${catalog.id}` })));
  const moods = all.filter((one) => /mood/.test(one.key));
  assert.ok(moods.length >= 5, `${moods.length} mood rows`);
  const read = await Promise.all(moods.slice(0, 5).map(({ addon, catalog }) => core.row(addon.id, catalog.id, catalog.apiType || catalog.type, 0)));
  const filled = read.filter((row) => row?.items.length);
  assert.ok(filled.length >= 3, `${filled.length} of 5 mood rows have titles`);
  for (const row of filled) {
    assert.equal(new Set(row.items.map((item) => item.id)).size, row.items.length, "no title twice in a row");
    assert.ok(row.items.every((item) => item.name && item.poster));
  }
  const rows = all.flatMap(({ addon, catalog }) => {
    const type = catalog.apiType || catalog.rawType;
    const key = `${addon.id}_${type}_${catalog.id}`;
    return home.order.includes(key) ? [{ key, title: catalog.name, addonId: addon.id, catalogId: catalog.id, type, items: [{ id: "tt1", type: "movie" }, { id: "tt2", type: "series" }] }] : [];
  });
  const pages = Object.fromEntries(["home", "movies", "shows"].map((page) => [page, core.onPage(page, rows)]));
  for (const [page, shown] of Object.entries(pages)) assert.ok(shown.length >= 8, `${page} has ${shown.length} rows`);
  const titles = (page) => pages[page].map((row) => row.key);
  assert.ok(!titles("movies").some((key) => key.includes("_series_")), "no show rows on Movies");
  assert.ok(!titles("shows").some((key) => key.includes("_movie_")), "no film rows on Shows");
  for (const page of ["movies", "shows"]) assert.ok(!pages[page].some((row) => /genre/i.test(row.key)), "no genre rows");
});
