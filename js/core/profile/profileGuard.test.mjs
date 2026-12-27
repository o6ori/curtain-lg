import assert from "node:assert/strict";
import test from "node:test";

const kept = new Map();
globalThis.localStorage = {
  getItem: (key) => (kept.has(key) ? kept.get(key) : null),
  setItem: (key, value) => kept.set(key, String(value)),
  removeItem: (key) => kept.delete(key),
  key: (at) => [...kept.keys()][at] ?? null,
  get length() {
    return kept.size;
  }
};
const { ProfileGuard } = await import("./profileGuard.js");
const { LocalStore } = await import("../storage/localStore.js");
const { digitOf, nextPinKey } = await import("../../ui/components/pinDialog.js");

const page = { status: "success", data: { items: [{ id: "tt1", type: "movie" }], hasMore: true } };

test("a kids profile sees nothing when the ratings can't be checked, others see everything", async () => {
  LocalStore.set("profileGuards", { 1: { pin: true, toOpen: true, atStart: false, limit: null }, 2: { limit: "kids" }, 3: { limit: "pg" } });
  LocalStore.set("activeProfileId", "1");
  assert.equal(await ProfileGuard.fitPage(page), page);
  LocalStore.set("activeProfileId", "2");
  assert.deepEqual((await ProfileGuard.fitPage(page)).data.items, []);
  LocalStore.set("activeProfileId", "3");
  assert.equal(await ProfileGuard.fitPage(page), page);
  assert.deepEqual((await ProfileGuard.fitPage(page, true)).data.items, []);
});

test("what is known about PINs before the shared code runs", () => {
  assert.equal(ProfileGuard.hasPin("1"), true);
  assert.equal(ProfileGuard.asksToOpen(1), true);
  assert.equal(ProfileGuard.asksAtStart("1"), false);
  assert.equal(ProfileGuard.asksAtStart("4"), false);
  assert.deepEqual(ProfileGuard.pins(), { 1: true, 2: false, 3: false });
});

test("the keypad stops at its edges, and number keys count", () => {
  assert.equal(nextPinKey(0, "left"), 0);
  assert.equal(nextPinKey(0, "up"), 0);
  assert.equal(nextPinKey(2, "right"), 2);
  assert.equal(nextPinKey(7, "down"), 10);
  assert.equal(nextPinKey(11, "down"), 11);
  assert.equal(digitOf({ keyCode: 53 }), "5");
  assert.equal(digitOf({ keyCode: 13, key: "Enter" }), null);
});
