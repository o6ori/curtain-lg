import assert from "node:assert/strict";
import test from "node:test";
import { askToClearTv, clearTvIfAsked } from "./clearTv.js";

function storageOf(values) {
  const map = new Map(Object.entries(values));
  return {
    get length() {
      return map.size;
    },
    key: (index) => [...map.keys()][index] ?? null,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    all: () => Object.fromEntries(map)
  };
}
const tv = () => storageOf({ profiles: "[1]", access_token: "old", refresh_token: "old", debridSettings: "key", appLocale: "nl", nuvio_web_installation_id: "tv-1" });

test("nothing happens unless it was asked for", async () => {
  const storage = tv();
  assert.equal(await clearTvIfAsked(storage, null), false);
  assert.equal(storage.all().profiles, "[1]");
});

test("clearing leaves the TV itself: its number and its language", async () => {
  const storage = tv();
  askToClearTv({}, storage);
  assert.equal(await clearTvIfAsked(storage, null), true);
  assert.deepEqual(storage.all(), { appLocale: "nl", nuvio_web_installation_id: "tv-1" });
  assert.equal(await clearTvIfAsked(storage, null), false);
});

test("for another account a copy is made first, and the new sign-in goes on", async () => {
  const storage = tv();
  let copied = null;
  askToClearTv({ session: { accessToken: "a", refreshToken: "r" }, copyFor: "another account" }, storage);
  await clearTvIfAsked(storage, null, async (about, from) => (copied = [about, from.getItem("profiles")]));
  assert.deepEqual(copied, ["another account", "[1]"]);
  assert.deepEqual(storage.all(), { access_token: "a", refresh_token: "r", appLocale: "nl", nuvio_web_installation_id: "tv-1" });
});

test("a TV that is switched off half way goes on with it", async () => {
  const storage = tv();
  askToClearTv({}, storage);
  const stuck = { deleteDatabase: () => { throw new Error("switched off"); } };
  const half = { ...storage, get length() { return storage.length; }, removeItem: (key) => { if (key === "debridSettings") throw new Error("switched off"); storage.removeItem(key); } };
  await assert.rejects(clearTvIfAsked(half, stuck));
  assert.equal(await clearTvIfAsked(storage, stuck), true);
  assert.equal(storage.getItem("debridSettings"), null);
});
