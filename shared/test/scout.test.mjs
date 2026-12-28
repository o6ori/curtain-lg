import test from "node:test";
import assert from "node:assert/strict";
import { start, until } from "./start.mjs";
import { tmdb } from "./tmdb.mjs";

const TMDB = "0123456789abcdef0123456789abcdef";
const LATE = 15000;

/** The core as a viewer with some history has it, with a page opened by name. */
function begin(options) {
  const all = start({
    assets: undefined,
    ...options,
    answers: (asked) => options?.answers?.(asked) || (asked.url.startsWith("curtain:meta/") ? { body: show(decodeURIComponent(asked.url.split("/")[2])) } : asked.url.startsWith("curtain:") ? { body: {} } : null)
  });
  const { core } = all;
  core.saveTmdbKey(TMDB);
  core.setWatched([101, 103, 105].map((id, i) => ({ contentId: `tt${id}`, contentType: "movie", title: `movie ${id}`, watchedAt: Date.now() - i * 86_400_000, season: null, episode: null })));
  core.setProgress([]);
  core.setLibrary([]);
  const open = (page, id = "") => {
    const now = { ways: [] };
    now.stop = core.scoutPage(page, id, (out) => (now.page = out), (way) => now.ways.push(way));
    now.row = (key) => now.page?.rows.find((row) => row.key === key);
    now.item = (kind, key = "") => now.page?.rows.flatMap((row) => row.items).find((item) => item.kind === kind && item.key === key);
    now.press = (kind, key = "") => core.scoutPress(page, id, kind, key);
    now.stand = (kind, key = "") => core.scoutStand(page, id, kind, key);
    now.given = (kind, key, text) => core.scoutGiven(page, id, kind, key, text);
    return now;
  };
  return { ...all, open };
}

const show = (id) => ({
  id, type: "series", name: `Show ${id}`, poster: "https://pictures.example/p.jpg", background: "https://pictures.example/b.jpg", logo: null, description: "About it", releaseInfo: "2015", genres: ["Comedy"],
  videos: Array.from({ length: 6 }, (_, i) => ({ id: `${id}:1:${i + 1}`, title: `Part ${i + 1}`, released: "2015-03-01T00:00:00.000Z", season: 1, episode: i + 1, overview: `What happens in ${i + 1}`, runtime: 22 }))
});

test("Your taste: its tabs, a genre to show or to leave out, and a title to open", async () => {
  // One actor is in all of them, or there would be no favourite.
  const star = { id: 77, name: "Star One", character: "Lead", profile_path: "/p77.jpg", order: 0 };
  const { core, open } = begin({
    answers: ({ url }) => {
      const found = /\/3\/(movie|tv)\/\d+\?/.test(url) && tmdb(url);
      return found ? { body: { ...found, credits: { ...found.credits, cast: [star, ...found.credits.cast] } } } : null;
    }
  });
  const stop = core.forYou(() => {});
  const taste = open("taste");
  await until(() => taste.row("titles")?.items.length && taste.page.rows.some((row) => row.look === "bars"), LATE);
  assert.match(taste.page.facts, /3 watched/i);
  assert.ok(taste.page.name);
  taste.stand("tab", "actors");
  await until(() => taste.row("people")?.items.length);
  taste.press("person", taste.row("people").items[0].key);
  await until(() => taste.ways.some((way) => way.to === "person" && way.name));
  const genre = taste.page.rows.flatMap((row) => row.items).find((item) => item.kind === "genre");
  taste.press("genre", genre.key);
  await until(() => taste.page.dialog);
  assert.equal(taste.page.dialog.items.length, 2);
  taste.press("showGenre", genre.key);
  const slice = await until(() => taste.ways.find((way) => way.to === "slice"));
  assert.ok(slice.folder.sources.length);
  taste.stop();
  stop();
});

test("One title at a time: saved for later through the page, passed over, and undone", async () => {
  const { asked, open } = begin();
  const one = open("one");
  await until(() => one.page?.name && one.item("save"), LATE);
  const first = one.page.name;
  one.press("save");
  await until(() => one.page.name && one.page.name !== first);
  const saved = await until(() => asked.find(({ url }) => url === "curtain:saved"));
  assert.equal(JSON.parse(saved.content).on, true);
  assert.equal(one.item("undo").off, false);
  one.press("undo");
  await until(() => one.page.name === first);
  one.press("details");
  await until(() => one.ways.some((way) => way.to === "title" && /^tmdb:/.test(way.id)));
  one.stop();
});

test("More filters: groups of tiles that open their titles", async () => {
  const { open } = begin();
  const filters = open("filters");
  await until(() => filters.row("slices")?.items.length);
  const groups = filters.row("group").items;
  assert.ok(groups.length > 3);
  const before = filters.row("slices").items[0].key;
  filters.stand("group", groups.find((group) => !group.on).key);
  await until(() => filters.row("slices").items[0].key !== before);
  filters.press("slice", filters.row("slices").items[0].key);
  const way = await until(() => filters.ways[0]);
  assert.ok(way.folder.title && way.folder.sources.length);
  filters.stop();
});

test("A mix of one's own: chosen, made, played from its page, and going on after an episode", async () => {
  const { core, open } = begin();
  const own = open("own");
  await until(() => own.row("shows")?.items.length && !own.item("mix").off, LATE);
  own.press("mix");
  const made = await until(() => own.ways.find((way) => way.to === "mix"), LATE);
  own.stop();
  core.scoutClose("own", "");
  const mix = open("mix", made.id);
  await until(() => mix.item("play") && !mix.item("play").off, LATE);
  assert.ok(mix.row("tabs").items.length > 2);
  mix.press("play");
  const { play } = await until(() => mix.ways.find((way) => way.to === "play"));
  assert.equal(play.mixId, made.id);
  assert.ok(play.videoId && play.show && play.season === 1);
  mix.stop();
  core.scoutHidden("mix", made.id);
  core.mixReturned(made.id, play.contentId, play.videoId, "ended");
  const again = open("mix", made.id);
  await until(() => again.item("stop"), LATE);
  assert.match(again.page.why, /\d/);
  again.press("stop");
  await until(() => !again.item("stop"));
  const ready = open("ready");
  await until(() => ready.item("own") && ready.row("mixes")?.items.length, LATE);
  again.press("edit");
  await until(() => again.page.dialog);
  again.given("rename", "", "Sunday");
  await until(() => again.page.title === "Sunday" && !again.page.dialog);
  again.given("find", "", "bob");
  await until(() => again.row("offers")?.items.length);
  assert.equal(core.scoutBack("mix", made.id), true);
  again.press("delete");
  await until(() => again.page.dialog);
  again.press("deleteNow");
  await until(() => again.ways.some((way) => way.to === "back"));
  again.stop();
  ready.stop();
});

const said = (question) => ({
  body: { choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ rowName: "Heists", titles: [{ title: "Film 1", year: 2011, type: "movie", reason: `Fits ${question}` }] }) } }], usage: { prompt_tokens: 100, completion_tokens: 50 } }
});

test("Asking: a wrong key is said, nothing is sent before the viewer agrees, and an answer can be kept", async () => {
  let good = false;
  const { asked, core, open } = begin({
    answers: ({ url, content }) => {
      if (!url.startsWith("https://openrouter.ai/")) return url.includes("/search/movie") ? { body: { results: [{ id: 1, title: "Film 1", original_title: "Film 1", release_date: "2011-05-10", poster_path: "/p1.jpg", backdrop_path: "/b1.jpg", vote_average: 7, vote_count: 900, overview: "About 1", genre_ids: [28] }], total_results: 1 } } : null;
      if (!good) return { status: 401, body: {} };
      return content ? said("it") : { body: { data: { limit_remaining: null } } };
    }
  });
  const ask = open("ask");
  await until(() => ask.item("ai", "openrouter"));
  ask.given("key", "openrouter", "sk-or-v1-wrong");
  await until(() => /key/i.test(ask.page.note) && !/testing/i.test(ask.page.note));
  assert.equal(await core.saveAiKey("openrouter", "sk-or-v1-wrong"), "REFUSED");
  good = true;
  ask.given("key", "openrouter", "sk-or-v1-0123456789012345678901234567890123456789");
  await until(() => ask.item("ask"));
  const questions = () => asked.filter(({ url, content }) => url.startsWith("https://openrouter.ai/") && content);
  ask.given("ask", "", "a heist film");
  await until(() => ask.page.dialog);
  assert.equal(questions().length, 0);
  assert.match(ask.page.dialog.reading, /a heist film/);
  ask.press("agree");
  await until(() => ask.row("found")?.items.length, LATE);
  assert.equal(ask.page.title, "Heists");
  assert.match(ask.row("found").items[0].line, /Fits/);
  ask.press("saveRow");
  await until(() => ask.item("saveRow").off);
  assert.equal(core.scoutBack("ask", ""), true);
  await until(() => ask.row("asked")?.items.some((item) => item.label === "a heist film"));
  const now = core.aiNow();
  assert.equal(now.services.find((one) => one.id === "openrouter").hasKey, true);
  assert.equal(now.limit, 100);
  core.setAiLimit(null);
  assert.equal(core.aiNow().limit, null);
  assert.ok(!JSON.stringify(now).includes("sk-or"));
  ask.stop();
});

test("Watching together: whoever has a PIN joins only once it is right", async () => {
  const { core } = begin();
  core.setProfiles([{ id: 1, name: "Ann" }, { id: 2, name: "Bo" }]);
  core.setPin(2, "1234", null);
  let page = null;
  const stop = core.forYou((now) => (page = now));
  await until(() => page?.picks.length && !page.loading, LATE);
  assert.equal(page.who, "Just me");
  assert.equal(core.forYouJoin(2, "1111", [], []).unlocked, false);
  assert.equal(page.whoOn, false);
  assert.equal(core.forYouJoin(2, "1234", [], []).unlocked, true);
  await until(() => page.whoOn && !page.loading);
  assert.match(page.who, /Bo/);
  core.forYouPress("who", "2");
  await until(() => !page.whoOn && !page.loading);
  core.forYouPress("like", page.picks[0].key);
  await until(() => !page.loading && /More like/.test(page.question));
  assert.equal(core.forYouBack(), true);
  await until(() => !page.loading);
  core.forYouPress("watch", "m");
  await until(() => !page.loading && page.save);
  core.forYouPress("save", "");
  await until(() => page.save.on);
  stop();
});
