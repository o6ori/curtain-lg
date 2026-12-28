import test from "node:test";
import assert from "node:assert/strict";
import { start } from "./start.mjs";

const fine = (data) => ({ body: { status: "success", data } });
const refused = { body: { status: "error", error: { code: "AUTH_BAD_APIKEY", message: "no" } } };

/** AllDebrid as its documentation describes it, with one season of a show ready. */
const allDebrid = ({ ready = true } = {}) => ({ url, headers, content }) => {
  if (!url.startsWith("https://api.alldebrid.com/")) return null;
  if (headers.Authorization !== "Bearer testkey") return refused;
  const path = new URL(url).pathname;
  if (path === "/v4.1/magnet/status") return fine({ magnets: content?.includes("id=") ? [{ id: 42, uploadDate: Math.floor(Date.now() / 1000) }] : [] });
  if (path === "/v4/magnet/upload") return fine({ magnets: [{ id: 42, hash: "a".repeat(40), ready }] });
  if (path === "/v4/magnet/files") return fine({ magnets: [{ id: 42, files: [{ n: "Show S01", e: [1, 2].map((e) => ({ n: `Show.S01E0${e}.mkv`, s: 5_000_000_000, l: `https://alldebrid.example/f/${e}` })) }] }] });
  if (path === "/v4/magnet/delete") return fine({ message: "gone" });
  if (path === "/v4/link/unlock") return fine({ link: `https://cdn.example/${decodeURIComponent(content).slice(-1)}.mkv`, filename: "Show.S01E02.mkv", filesize: 5_000_000_000 });
  return null;
};

const stream = {
  name: "Show 1080p", title: "Show", addonName: "Addon",
  clientResolve: { type: "torrent", infoHash: "a".repeat(40), magnetUri: `magnet:?xt=urn:btih:${"a".repeat(40)}`, service: "alldebrid", title: "Show", season: 1, episode: 2, isCached: true }
};

test("a torrent plays from AllDebrid with the owner's key", async () => {
  const { core, asked, kept } = start({ answers: allDebrid() });
  await core.saveDebridKeys({ alldebrid: " testkey " });
  const link = await core.debridLink("alldebrid", stream, 1, 2, true);
  assert.deepEqual(link, { answer: "Success", url: "https://cdn.example/2.mkv", filename: "Show.S01E02.mkv", size: 5_000_000_000 });
  assert.ok(asked.every((one) => !one.url.includes("testkey")), "the key is only sent as a header");
  assert.ok(!asked.some((one) => one.url.endsWith("/delete")));
  assert.ok(Object.keys(kept).length);
});

test("what is not ready is taken out again; a wrong key and no key say so", async () => {
  const waiting = start({ answers: allDebrid({ ready: false }) });
  await waiting.core.saveDebridKeys({ alldebrid: "testkey" });
  assert.equal((await waiting.core.debridLink("alldebrid", stream, 1, 2, true)).answer, "NotCached");
  assert.ok(waiting.asked.some((one) => one.url.endsWith("/v4/magnet/delete")));

  const wrong = start({ answers: allDebrid() });
  await wrong.core.saveDebridKeys({ alldebrid: "other" });
  assert.equal((await wrong.core.debridLink("alldebrid", stream, 1, 2, true)).answer, "AccountRefused");

  const none = start({ answers: allDebrid() });
  assert.equal((await none.core.debridLink("alldebrid", stream, 1, 2, true)).answer, "MissingApiKey");
  assert.ok(!none.asked.some((one) => one.url.includes("alldebrid")));
});

const at = (service) => ({ ...stream, clientResolve: { ...stream.clientResolve, service } });

/** Deepbrid as its guide describes it; [torrent] is what it says about the one that was added. */
const deepbrid = (torrent, before = []) => {
  let listed = false;
  return ({ verb, url, headers }) => {
    if (!url.startsWith("https://www.deepbrid.com/api/v1/")) return null;
    if (headers.Authorization !== "Bearer testkey") return { status: 401, body: { error: 401 } };
    const call = `${verb} ${new URL(url).pathname.slice("/api/v1/torrents/".length)}`;
    if (call === "POST add") return { body: { error: 0, id: 7 } };
    if (call === "DELETE delete/7") return { body: { error: 0, deleted: 1 } };
    if (call !== "GET info") return null;
    if (listed) return { body: torrent };
    listed = true;
    return { body: before };
  };
};

test("Deepbrid gives the wanted episode, and what is not ready is taken out again unless the viewer had added it", async () => {
  const links = [1, 2].map((e) => `/d/Show.S01E0${e}.mkv?signed`);
  const ready = start({ answers: deepbrid({ id: 7, filename: "Show", links, status: "downloaded" }) });
  await ready.core.saveDebridKeys({ deepbrid: "testkey" });
  assert.deepEqual(await ready.core.debridLink("deepbrid", at("deepbrid"), 1, 2, true), { answer: "Success", url: "https://www.deepbrid.com/d/Show.S01E02.mkv?signed", filename: "Show.S01E02.mkv", size: null });

  const waiting = { id: 7, links: [], status: "downloading" };
  for (const [before, removed] of [[[], true], [[{ id: 7 }], false]]) {
    const tv = start({ answers: deepbrid(waiting, before) });
    await tv.core.saveDebridKeys({ deepbrid: "testkey" });
    assert.equal((await tv.core.debridLink("deepbrid", at("deepbrid"), 1, 2, true)).answer, "NotCached");
    assert.equal(tv.asked.some((one) => one.verb === "DELETE"), removed);
  }

  const ahead = start({ answers: deepbrid(waiting) });
  await ahead.core.saveDebridKeys({ deepbrid: "testkey" });
  assert.equal((await ahead.core.debridLink("deepbrid", at("deepbrid"), 1, 2, false)).answer, "NotCached");
  assert.ok(!ahead.asked.some((one) => one.url.includes("deepbrid")), "nothing is added to an account ahead of a press");
  await ahead.core.saveDebridKeys({ deepbrid: "other" });
  assert.equal((await ahead.core.debridLink("deepbrid", at("deepbrid"), 1, 2, true)).answer, "AccountRefused");
});

test("LinkSnappy keeps the cookie of a sign-in, never the password, and plays from where its link leads", async () => {
  const answers = ({ url, headers }) => {
    if (url === "https://linksnappy.com/get/2") return { status: 206, body: "", url: "https://cdn.example/Show.S01E02.mkv" };
    if (!url.startsWith("https://linksnappy.com/api/")) return null;
    const call = new URL(url);
    const name = call.pathname.slice("/api/".length);
    if (name === "AUTHENTICATE") return call.searchParams.get("password") === "pass word"
      ? { body: { status: "OK", error: false }, headers: { "set-cookie": "Auth=abc; expires=Thu, 01 Jan 2032 00:00:00 GMT; path=/,user=viewer; path=/" } }
      : { body: { status: "ERROR", error: "Incorrect username or password" }, headers: { "set-cookie": "s=1" } };
    if (headers.Cookie !== "Auth=abc; user=viewer") return { body: { status: "ERROR", error: "Please log in first" } };
    if (name === "torrents/HASHCHECK") return { body: { status: "OK", error: false, return: "CACHED" } };
    if (name === "torrents/ADDMAGNET") return { body: { status: "OK", error: false, return: [{ torrentid: "9" }] } };
    if (name === "torrents/START") return { body: { status: "OK", error: false } };
    return { body: { status: "OK", error: false, return: { Show: { "1": { isVideo: "y", name: "Show.S01E01.mkv", size: 1, downloadLink: "https://linksnappy.com/get/1" }, "2": { isVideo: "y", name: "Show.S01E02.mkv", size: 2, downloadLink: "https://linksnappy.com/get/2" } } } } };
  };
  const { core, kept } = start({ answers });
  assert.equal(await core.linkSnappySignIn("viewer", "wrong") ?? null, null);
  const cookie = await core.linkSnappySignIn(" viewer ", "pass word");
  assert.equal(cookie, "Auth=abc; user=viewer");
  await core.saveDebridKeys({ linksnappy: cookie });
  assert.deepEqual(await core.debridLink("linksnappy", at("linksnappy"), 1, 2, true), { answer: "Success", url: "https://cdn.example/Show.S01E02.mkv", filename: "Show.S01E02.mkv", size: 2 });
  assert.ok(!JSON.stringify(kept).includes("pass word"));
  await core.saveDebridKeys({ linksnappy: "Auth=old" });
  assert.equal((await core.debridLink("linksnappy", at("linksnappy"), 1, 2, true)).answer, "AccountRefused");
});
