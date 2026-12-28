import assert from "node:assert/strict";
import test from "node:test";
import { createSleepTimer, minutesLeft } from "./sleepTimer.js";

test("it runs, warns in the last half minute and is due", () => {
  let now = 0;
  const timer = createSleepTimer(() => now);
  assert.equal(timer.phase().name, "idle");
  timer.set("15");
  assert.deepEqual(timer.phase(), { name: "running", secondsLeft: 900 });
  assert.equal(minutesLeft(timer.phase().secondsLeft), 15);
  now = 870000;
  assert.deepEqual(timer.phase(), { name: "warning", secondsLeft: 30 });
  now = 900000;
  assert.equal(timer.phase().name, "due");
});

test("the next film starts without a timer that is over, but keeps one that runs", () => {
  let now = 0;
  const timer = createSleepTimer(() => now);
  timer.set("end");
  assert.equal(timer.stopsAtEnd(), true);
  timer.onPlayerOpened();
  assert.equal(timer.choice(), "off");
  timer.set("30");
  timer.onPlayerOpened();
  assert.equal(timer.choice(), "30");
  now = 31 * 60000;
  timer.onPlayerOpened();
  assert.equal(timer.choice(), "off");
});
