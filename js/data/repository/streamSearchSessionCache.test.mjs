import assert from "node:assert/strict";
import test from "node:test";
import { StreamSearchSessionCache } from "./streamSearchSessionCache.js";

const key = { type: "movie", videoId: "tt1" };
const found = { status: "success", data: [{ addonName: "A", streams: [{ url: "https://x/1" }] }] };

/** A search that answers when [finish] is called; [state] counts how often it was started and whether it was ended. */
function search() {
  const state = { started: 0, ended: false, finish: null };
  state.producer = ({ signal, emitChunk }) => {
    state.started += 1;
    signal.addEventListener("abort", () => (state.ended = true));
    emitChunk(found);
    return new Promise((resolve) => (state.finish = () => resolve(found)));
  };
  return state;
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

test("Play joins the search the title's page started and hears what is already there", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const cache = new StreamSearchSessionCache();
  const one = search();
  const leaving = new AbortController();
  void cache.observe(key, { signal: leaving.signal, dropUnused: true, producer: one.producer });
  await tick();
  leaving.abort();
  const chunks = [];
  const play = cache.observe(key, { onChunk: (chunk) => chunks.push(chunk), producer: one.producer });
  assert.equal(chunks.length, 1);
  t.mock.timers.tick(5000);
  assert.equal(one.ended, false);
  one.finish();
  assert.equal((await play).data.length, 1);
  assert.equal(one.started, 1);
});

test("leaving the title without Play ends its search, a finished one is kept", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const cache = new StreamSearchSessionCache();
  const one = search();
  const leaving = new AbortController();
  void cache.observe(key, { signal: leaving.signal, dropUnused: true, producer: one.producer });
  await tick();
  leaving.abort();
  t.mock.timers.tick(1500);
  assert.equal(one.ended, true);
  assert.equal(cache.size, 0);

  const two = search();
  const again = new AbortController();
  const done = cache.observe(key, { signal: again.signal, dropUnused: true, producer: two.producer });
  await tick();
  two.finish();
  await done;
  again.abort();
  t.mock.timers.tick(1500);
  assert.equal(two.ended, false);
  assert.equal(cache.size, 1);
});
