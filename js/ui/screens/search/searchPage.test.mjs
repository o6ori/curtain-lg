import assert from "node:assert/strict";
import test from "node:test";
import { KEYS, stepOnKeys, typed } from "./searchKeys.js";
import { bestFirst, mixed } from "./titleOrder.js";

const at = (key) => KEYS.findIndex((one) => one.key === key);
const from = (key, ...directions) =>
  directions.reduce((place, direction) => stepOnKeys(place, direction), { key: at(key), column: KEYS[at(key)].column });

test("the remote goes over the keys and out at their edges", () => {
  assert.equal(from("Q", "right").key, at("W"));
  assert.equal(from("Q", "down").key, at("A"));
  assert.equal(from("Q", "up").key, at("1"));
  assert.equal(from("A", "left"), "left");
  assert.equal(from("1", "up"), "up");
  assert.equal(from("P", "right"), "right");
  assert.equal(from("L", "right"), "right");
  assert.equal(from("P", "down").key, at("L"));
  assert.equal(from("P", "down", "up").key, at("P"));
  assert.equal(from("P", "down", "down").key, at("delete"));
  assert.equal(from("M", "right").key, at("delete"));
  assert.equal(from("delete", "left").key, at("M"));
  assert.equal(from("delete", "right"), "right");
  assert.equal(from("V", "down").key, at("space"));
  assert.equal(from("V", "down", "up").key, at("V"));
  assert.equal(from("space", "down"), "down");
});

test("keys write, a space only after a word", () => {
  assert.equal(["N", "O", "space", "space", "W", "1", "delete"].reduce(typed, ""), "no w");
  assert.equal(typed("", "space"), "");
  assert.equal(typed("", "delete"), "");
});

const title = (id, name, more) => ({ id, type: "movie", title: name, ...more });

test("rows become one list, taken in turn and without doubles", () => {
  const list = mixed([[title("1", "One"), title("2", "Two", { releaseInfo: "2001" })], [title("3", "Three"), title("1", "One"), title("tmdb:2", "Two", { releaseInfo: "2001" })]]);
  assert.deepEqual(list.map((item) => item.id), ["1", "3", "2"]);
});

test("the best match comes first", () => {
  const found = [title("1", "The North Water"), title("2", "Northern Lights"), title("3", "North"), title("4", "Something else"), title("5", "North Face")];
  assert.deepEqual(bestFirst([found], "north").map((item) => item.id), ["3", "5", "2", "1", "4"]);
  assert.equal(bestFirst([[title("1", "Else"), title("2", "Amélie")]], "amelie")[0].id, "2");
  assert.deepEqual(bestFirst([[title("1", "Near"), title("2", "Nearer")], [title("3", "Far")]], "xyz").map((item) => item.id), ["1", "2", "3"]);
});
