import test from "node:test";
import assert from "node:assert/strict";
import { start, until } from "./start.mjs";

test("For you: picks, moods, lengths and a surprise, each with its reason", async () => {
  const { core } = start();
  core.saveTmdbKey("0123456789abcdef0123456789abcdef");
  core.setWatched([101, 103, 105].map((id, i) => ({ contentId: `tt${id}`, contentType: "movie", title: `movie ${id}`, watchedAt: Date.now() - i * 86_400_000, season: null, episode: null })));
  core.setProgress([]);
  core.setLibrary([]);
  let page = null;
  const stop = core.forYou((now) => { page = now; });
  await until(() => page && !page.loading && page.picks.length, 20000);
  assert.equal(page.picks.length, 12);
  assert.ok(page.picks.every((pick) => pick.title && pick.line && /^tmdb:\d+$/.test(pick.id)));
  assert.deepEqual(page.watch.map((one) => one.label), ["Anything", "Movie", "Series", "Anime", "Documentary"]);
  await until(() => page.hero?.logo !== undefined && /\dh \d+m|min/.test(page.hero.meta));
  const first = page.turn;
  const mood = page.tabs.find((tab) => tab.kind === "mood");
  core.forYouFocus("mood", mood.key);
  await until(() => !page.loading && page.turn > first);
  assert.ok(page.tabs.find((tab) => tab.key === mood.key && tab.on));
  core.forYouPress("watch", "s");
  await until(() => !page.loading && page.picks.length && page.picks.every((pick) => pick.type === "series"));
  assert.ok(page.lengths.length > 2);
  await until(() => /season/.test(page.hero.meta));
  core.forYouPress("surprise", "");
  await until(() => !page.loading && page.tabs[0].kind === "another");
  assert.ok(page.picks.length > 0 && page.picks.length < 12);
  const before = page.picks.map((pick) => pick.key);
  core.forYouPress("another", "");
  await until(() => !page.loading && page.picks.some((pick) => !before.includes(pick.key)));
  assert.equal(core.forYouBack(), true);
  assert.equal(core.forYouBack(), false);
  stop();
});

test("For you says what is missing without a TMDB key", async () => {
  const { core } = start({ answers: ({ url }) => (url.includes("api_key=&") ? { status: 401, body: {} } : null) });
  let page = null;
  core.setWatched([]);
  core.setProgress([]);
  core.setLibrary([]);
  core.forYou((now) => { page = now; });
  await until(() => page?.none.length, 15000);
  assert.match(page.none[0], /TMDB key/);
});
