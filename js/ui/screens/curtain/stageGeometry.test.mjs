import assert from "node:assert/strict";
import test from "node:test";
import { CARD_STEP, FRAME_EXTRA, STAGE, cardAfter, cardAt, cardsNear, rowAt, rowsAt, trackAt } from "./stageGeometry.js";

test("the chosen poster stands under the frame and the next one right beside it", () => {
  for (const chosen of [0, 3, 9]) {
    assert.equal(cardAt(chosen, chosen, true) + trackAt(chosen), 0);
    assert.equal(cardAt(chosen + 1, chosen, true) + trackAt(chosen), STAGE.frameWidth + STAGE.gap);
    assert.equal(cardAt(chosen - 1, chosen, true) + trackAt(chosen), -CARD_STEP);
  }
});

test("one press moves the row and one single poster", () => {
  const moved = [0, 1, 2, 3, 4, 5].filter((card) => cardAt(card, 2, true) !== cardAt(card, 1, true));
  assert.deepEqual(moved, [2]);
  assert.equal(cardAt(2, 1, true) - cardAt(2, 2, true), FRAME_EXTRA);
});

test("the chosen row stands at the top and leaves room for the title's details", () => {
  assert.equal(rowAt(4, 4) + rowsAt(4), 0);
  assert.equal(rowAt(5, 4) + rowsAt(4) - (rowAt(4, 3) + rowsAt(3)), 0);
  assert.ok(rowAt(1, 0) > rowAt(1, 1));
});

test("the end of a row loops back, but not under a held key or while more is coming", () => {
  assert.equal(cardAfter(9, 10, 1), 0);
  assert.equal(cardAfter(9, 10, 1, { held: true }), 9);
  assert.equal(cardAfter(9, 10, 1, { more: true }), 9);
  assert.equal(cardAfter(0, 10, -1), 0);
  assert.equal(cardAfter(0, 1, 1), 0);
  assert.deepEqual(cardsNear(1, 5, 3, 9), [0, 4]);
});
