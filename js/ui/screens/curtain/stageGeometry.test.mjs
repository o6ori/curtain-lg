import assert from "node:assert/strict";
import test from "node:test";
import { CARD_STEP, FRAME_EXTRA, SPOT, STAGE, setPosters, cardAfter, cardAt, cardsNear, rowAt, rowsAt, trackAt } from "./stageGeometry.js";

// The sizes are thirds of a poster, so the last digits may differ.
const same = (one, other) => assert.ok(Math.abs(one - other) < 0.001, `${one} is not ${other}`);

test("the chosen poster stands under the frame and the next one right beside it", () => {
  for (const chosen of [0, 3, 9]) {
    same(cardAt(chosen, chosen, true) + trackAt(chosen), 0);
    same(cardAt(chosen + 1, chosen, true) + trackAt(chosen), STAGE.frameWidth + STAGE.gap);
    same(cardAt(chosen - 1, chosen, true) + trackAt(chosen), -CARD_STEP);
  }
});

test("one press moves the row and one single poster", () => {
  const moved = [0, 1, 2, 3, 4, 5].filter((card) => cardAt(card, 2, true) !== cardAt(card, 1, true));
  assert.deepEqual(moved, [2]);
  same(cardAt(2, 1, true) - cardAt(2, 2, true), FRAME_EXTRA);
});

test("the chosen row stands at the top and leaves room for the title's details", () => {
  same(rowAt(4, 4) + rowsAt(4), 0);
  same(rowAt(5, 4) + rowsAt(4) - (rowAt(4, 3) + rowsAt(3)), 0);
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

test("on the spotlight the first row begins right below the box", () => {
  same(rowsAt(0, true) + STAGE.top, SPOT.top + SPOT.height + SPOT.below);
  same(rowsAt(3, false), -rowAt(3, 3));
});

test("the poster settings change every size along, and the usual width is the size it always was", () => {
  const before = { ...STAGE };
  setPosters({ width: 104 });
  same(STAGE.posterWidth / before.posterWidth, 104 / 126);
  same(CARD_STEP, STAGE.posterWidth + STAGE.gap);
  setPosters({ wide: true });
  same(FRAME_EXTRA, 0);
  setPosters();
  assert.deepEqual(STAGE, before);
});
