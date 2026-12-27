import assert from "node:assert/strict";
import test from "node:test";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const { cloneValue } = await import("./profileScopedStore.js");

test("a copy is what JSON would have made of it", () => {
  const values = [
    null,
    "a",
    0,
    false,
    Number.NaN,
    [],
    {},
    [1, undefined, Infinity, [null]],
    { a: undefined, b: { c: [1, { d: "e" }] }, f: () => 1, g: null },
    { at: new Date(5) },
    JSON.parse('{"__proto__":{"x":1},"y":2}')
  ];
  for (const value of values) assert.equal(JSON.stringify(cloneValue(value)), JSON.stringify(value));
});

test("the copy shares nothing with the original", () => {
  const original = { list: [{ on: true }] };
  const copy = cloneValue(original);
  copy.list[0].on = false;
  assert.equal(original.list[0].on, true);
});
