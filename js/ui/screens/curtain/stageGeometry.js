/**
 * The sizes of Curtain's pages and where everything stands, taken from the Fire TV app (FeaturedRows.kt), in half dp:
 * the screen is 2560 of them wide. Posters keep their size there, so theirs are a third more. The wide frame stands still over the start of the chosen row; the posters slide past beneath it.
 */
export const STAGE = {
  start: 48,
  top: 132,
  titleHeight: 50,
  titleBottom: 28,
  posterWidth: 461.33,
  posterHeight: 690.67,
  frameWidth: 1229.33,
  gap: 24,
  rowGap: 48,
  detailsHeight: 160
};

export const CARD_STEP = STAGE.posterWidth + STAGE.gap;
export const ROW_STEP = STAGE.titleHeight + STAGE.titleBottom + STAGE.posterHeight + STAGE.rowGap;
/** How much wider the frame is than the poster under it. */
export const FRAME_EXTRA = STAGE.frameWidth - STAGE.posterWidth;

export const rowsAt = (selected) => -selected * ROW_STEP;
export const rowAt = (row, selected) => row * ROW_STEP + (row > selected ? STAGE.detailsHeight : 0);
export const trackAt = (chosen) => -chosen * CARD_STEP;
/** A row that isn't the chosen one closes the gap the frame made. */
export const cardAt = (card, chosen, open) => card * CARD_STEP + (open && card > chosen ? FRAME_EXTRA : 0);

/** Which card a press along the row goes to: a fresh press on the last card goes back to the first, a held one stops. */
export function cardAfter(chosen, count, by, { held = false, more = false } = {}) {
  const next = chosen + by;
  if (next < 0) return 0;
  if (next < count) return next;
  return held || more || count < 2 ? count - 1 : 0;
}

/** Up and Down keep the column: a row left at its [chosen] card is entered there. */
export const rowAfter = (selected, count, by) => {
  const next = selected + by;
  return next >= 0 && next < count ? next : selected;
};

/** The cards that have to be there: those on screen, and a few to both sides for the next presses. */
export function cardsNear(chosen, count, before, after) {
  return [Math.max(0, chosen - before), Math.min(count - 1, chosen + after)];
}
