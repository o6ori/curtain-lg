import assert from "node:assert/strict";
import { test } from "node:test";
import { start } from "./start.mjs";

test("A typo still finds the title, nearest first", () => {
  const { core } = start();
  assert.deepEqual([...core.nearestTitles("harbr", ["Static", "The Harbor", "Harbor Lights"])], [2, 1]);
  assert.deepEqual([...core.nearestTitles("cat", ["Car"])], []);
  assert.ok([...core.looserQueries("harbr lights")].includes("ligh"));
});
