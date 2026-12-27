import assert from "node:assert/strict";
import { test } from "node:test";
import { start, until } from "./start.mjs";

const TOKEN = "t".repeat(60);

/** AniList and Simkl with one anime: Simkl 7 is AniList 21, twelve episodes. */
function service({ listed = null, down = () => false, over = () => false } = {}) {
  const saved = [];
  const answers = ({ url, headers, content }) => {
    if (url.startsWith("https://api.simkl.com/")) {
      if (url.includes("/redirect")) return { status: 200, body: {} };
      return { body: [] };
    }
    if (!url.startsWith("https://graphql.anilist.co")) return null;
    if (down()) return { status: 503, body: "{}" };
    if (over() || headers.Authorization !== `Bearer ${TOKEN}`) return { status: 400, body: { errors: [{ message: "Invalid token", status: 400 }] } };
    const { query, variables } = JSON.parse(content);
    if (query.includes("Viewer")) return { body: { data: { Viewer: { id: 1, name: "mika" } } } };
    if (query.startsWith("query")) return { body: { data: { Media: { id: variables.id, episodes: 12, mediaListEntry: listed } } } };
    saved.push(variables);
    return { body: { data: { SaveMediaListEntry: { id: 1 } } } };
  };
  return { answers, saved };
}

test("a pasted token signs in, stays after a restart, and is never kept in plain", async () => {
  const { answers } = service();
  const { core, kept } = start({ answers });
  const told = [];
  core.aniList((now) => told.push({ ...now }), () => {});
  await until(() => told.length);
  assert.equal(told[0].signedIn, false);
  assert.equal(await core.signInToAniList("short"), "WRONG_SHAPE");
  assert.equal(await core.signInToAniList("x".repeat(60)), "REFUSED");
  assert.equal(await core.signInToAniList(` ${TOKEN}\n`), "SAVED");
  await until(() => told.some((now) => now.signedIn && now.name === "mika"));
  await until(() => Object.keys(kept).some((name) => name.includes("anilist")));
  assert.ok(!JSON.stringify(kept).includes(TOKEN));

  const again = start({ answers, saved: kept });
  const later = [];
  again.core.aniList((now) => later.push({ ...now }), () => {});
  await until(() => later.some((now) => now.signedIn));
  again.core.signOutOfAniList();
  await until(() => later.at(-1).signedIn === false);
});

test("the end of an episode moves the list on, and the last one completes it", async () => {
  const { answers, saved } = service({ listed: { status: "CURRENT", progress: 4, repeat: 0 } });
  const { core } = start({ answers });
  await core.signInToAniList(TOKEN);
  const episode = (n) => ({ id: "anilist:21", type: "series", videoId: `anilist:21:${n}`, season: 1, episode: n });
  await core.aniListWatched([episode(3)]);
  assert.equal(saved.length, 0);
  await core.aniListWatched([episode(5)]);
  assert.deepEqual(saved.pop(), { mediaId: 21, progress: 5, status: "CURRENT" });
  await core.aniListWatched([episode(12)]);
  assert.deepEqual(saved.pop(), { mediaId: 21, progress: 12, status: "COMPLETED" });
  assert.equal(await core.aniListRate({ id: "anilist:21", type: "series" }, 8), true);
  assert.equal(saved.pop().score, 80);
  // A whole show at once says nothing about what was watched.
  await core.aniListWatched([{ id: "anilist:21", type: "series" }]);
  assert.equal(saved.length, 0);
});

test("what AniList could not take is kept for later", async () => {
  let down = true;
  const { answers } = service({ down: () => down });
  const { core, kept } = start({ answers });
  let ended = 0;
  core.aniList(() => {}, () => (ended += 1));
  down = false;
  await core.signInToAniList(TOKEN);
  down = true;
  await core.aniListWatched([{ id: "anilist:21", type: "series", season: 1, episode: 5 }]);
  await until(() => Object.values(kept).some((text) => text.includes("anilist:21")));
  assert.equal(ended, 0);
});

test("a sign-in that AniList took back is told once, and the page sees it is over", async () => {
  let over = false;
  const { answers, saved } = service({ over: () => over });
  const { core } = start({ answers });
  let ended = 0;
  const told = [];
  core.aniList((now) => told.push({ ...now }), () => (ended += 1));
  await core.signInToAniList(TOKEN);
  over = true;
  const mark = [{ id: "anilist:21", type: "series", season: 1, episode: 5 }];
  await core.aniListWatched(mark);
  await until(() => told.at(-1).ended);
  await core.aniListWatched(mark);
  assert.equal(told.at(-1).signedIn, false);
  assert.equal(ended, 1);
  assert.equal(saved.length, 0);
});
