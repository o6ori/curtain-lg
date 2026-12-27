import assert from "node:assert/strict";
import test from "node:test";

const press = [];
globalThis.addEventListener = (name, tell) => press.push(tell);
const { whenCalm } = await import("./whenCalm.js");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test("work runs one piece after the other, also when one fails", async () => {
  const done = [];
  whenCalm(async () => {
    await wait(30);
    done.push("one");
  });
  whenCalm(() => {
    throw new Error("no");
  });
  whenCalm(() => done.push("three"));
  await wait(10);
  assert.deepEqual(done, []);
  await wait(120);
  assert.deepEqual(done, ["one", "three"]);
});

test("a press puts it off, but not for ever", async () => {
  const done = [];
  press.forEach((tell) => tell());
  whenCalm(() => done.push("calm"));
  await wait(400);
  assert.deepEqual(done, []);
  await wait(1300);
  assert.deepEqual(done, ["calm"]);
  press.forEach((tell) => tell());
  whenCalm(() => done.push("late"), { within: 50 });
  await wait(400);
  assert.deepEqual(done, ["calm", "late"]);
});
