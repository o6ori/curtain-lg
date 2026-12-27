/** The keys of the search page: six across, letters and digits, and under them Space and Delete. */
export const COLUMNS = 6;
const SIGNS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890"];
const LETTER_ROWS = SIGNS.length / COLUMNS;

export const KEYS = [
  ...SIGNS.map((sign, at) => ({ key: sign, row: Math.floor(at / COLUMNS), column: at % COLUMNS, width: 1 })),
  { key: "space", row: LETTER_ROWS, column: 0, width: 4 },
  { key: "delete", row: LETTER_ROWS, column: 4, width: 2 }
];

const under = (row, column) => KEYS.findIndex((key) => key.row === row && column >= key.column && column < key.column + key.width);

/**
 * Where a press goes from [place] ({ key, column }): another place, or the side it leaves the keys by. The column stays
 * what it was on the way over the wide keys, so Down and Up again end where they began.
 */
export function stepOnKeys({ key, column }, direction) {
  const { row, column: start, width } = KEYS[key];
  const to = { left: [row, start - 1], right: [row, start + width], up: [row - 1, column], down: [row + 1, column] }[direction];
  const next = under(...to);
  if (next < 0) return direction;
  return { key: next, column: direction === "up" || direction === "down" ? column : to[1] };
}

/** What stands there once [key] was pressed after [text]. */
export function typed(text, key) {
  if (key === "delete") return [...text].slice(0, -1).join("");
  if (key === "space") return text && !text.endsWith(" ") ? `${text} ` : text;
  return text + key.toLowerCase();
}
