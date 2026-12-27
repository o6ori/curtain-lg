import assert from "node:assert/strict";
import { test } from "node:test";
import { start } from "./start.mjs";

test("a PIN is kept, checked, changed and forgotten, and limits lean on the main profile's", async () => {
  const { core } = await start();
  core.setProfiles([{ id: 1, name: "Sam" }, { id: 2, name: "Pim" }]);
  assert.equal(core.setPin(1, "1234", null), true);
  assert.equal(core.pins()[1], true);
  assert.equal(core.checkPin(1, "4321").unlocked, false);
  assert.equal(core.checkPin(1, "1234").unlocked, true);
  assert.equal(core.setPin(1, "5555", "0000"), false);
  assert.equal(core.setPin(1, "5555", "1234"), true);
  assert.equal(core.checkPin(1, "5555").unlocked, true);
  core.setLimit(2, "kids");
  assert.equal(core.limit(2).now, "kids");
  assert.equal(core.mainPinToAdd(), true);
  assert.equal(core.mainPinToRemove(2), true);
  core.profile(2);
  assert.equal(core.kidsLocked(), true);
  core.forgetPin(1);
  assert.ok(!core.pins()[1]);
  assert.equal(core.limit(2).now, "kids");
});
