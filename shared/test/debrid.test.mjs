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
  await core.saveAllDebridKey(" testkey ");
  const link = await core.allDebridLink(stream, 1, 2);
  assert.deepEqual(link, { answer: "Success", url: "https://cdn.example/2.mkv", filename: "Show.S01E02.mkv", size: 5_000_000_000 });
  assert.ok(asked.every((one) => !one.url.includes("testkey")), "the key is only sent as a header");
  assert.ok(!asked.some((one) => one.url.endsWith("/delete")));
  assert.ok(Object.keys(kept).length);
});

test("what is not ready is taken out again; a wrong key and no key say so", async () => {
  const waiting = start({ answers: allDebrid({ ready: false }) });
  await waiting.core.saveAllDebridKey("testkey");
  assert.equal((await waiting.core.allDebridLink(stream, 1, 2)).answer, "NotCached");
  assert.ok(waiting.asked.some((one) => one.url.endsWith("/v4/magnet/delete")));

  const wrong = start({ answers: allDebrid() });
  await wrong.core.saveAllDebridKey("other");
  assert.equal((await wrong.core.allDebridLink(stream, 1, 2)).answer, "AccountRefused");

  const none = start({ answers: allDebrid() });
  assert.equal((await none.core.allDebridLink(stream, 1, 2)).answer, "MissingApiKey");
  assert.ok(!none.asked.some((one) => one.url.includes("alldebrid")));
});
