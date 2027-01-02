/**
 * The sizes of Curtain's pages and where everything stands, taken from the Fire TV app (FeaturedRows.kt), in half dp:
 * the screen is 2560 of them wide. Posters keep their size there, so theirs are a third more. The wide frame stands still over the start of the chosen row; the posters slide past beneath it.
 */
const USUAL_WIDTH = 126;
const UPRIGHT = { posterWidth: 461.33, posterHeight: 690.67, frameWidth: 1229.33 };
/** Wide cards: the frame is as large as the card it covers, so nothing opens up. */
const WIDE = { posterWidth: 859.5, posterHeight: 483.47, frameWidth: 859.5 };

/** Those of the posters follow the settings, see setPosters. */
export const STAGE = {
  start: 48,
  top: 132,
  titleHeight: 50,
  titleBottom: 28,
  ...UPRIGHT,
  gap: 24,
  rowGap: 48,
  detailsHeight: 160,
  wide: false
};

/** The spotlight: a box right under the menu, with the top of the first row below it. */
export const SPOT = { top: 132, height: 1113, below: 26 };

export let CARD_STEP;
export let ROW_STEP;
/** How much wider the frame is than the poster under it. */
export let FRAME_EXTRA;

/** [width] is the poster width of the settings, in dp. */
export function setPosters({ width = USUAL_WIDTH, wide = false } = {}) {
  const scale = width / USUAL_WIDTH;
  Object.entries(wide ? WIDE : UPRIGHT).forEach(([name, size]) => (STAGE[name] = size * scale));
  STAGE.wide = wide;
  CARD_STEP = STAGE.posterWidth + STAGE.gap;
  ROW_STEP = STAGE.titleHeight + STAGE.titleBottom + STAGE.posterHeight + STAGE.rowGap;
  FRAME_EXTRA = STAGE.frameWidth - STAGE.posterWidth;
}
setPosters();

/** How far the rows stand further down while the remote is on the spotlight above them. */
export const SPOT_SHIFT = SPOT.top + SPOT.height + SPOT.below - STAGE.top;

export const rowsAt = (selected, onSpot = false) => (onSpot ? SPOT_SHIFT : -selected * ROW_STEP);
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
