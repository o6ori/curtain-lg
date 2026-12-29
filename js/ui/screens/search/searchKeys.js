/** The keys of the search page as on any keyboard: digits, the three rows of letters with Delete after them, and Space. */
export const COLUMNS = 10;
const LINES = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const LAST = LINES.length - 1;

export const KEYS = [
  // [shift] is how far a shorter line stands in, in keys.
  ...LINES.flatMap((line, row) => [...line].map((sign, column) => ({ key: sign, row, column, width: 1, shift: row === 2 ? 0.5 : 0 }))),
  { key: "delete", row: LAST, column: LINES[LAST].length, width: COLUMNS - LINES[LAST].length, shift: 0 },
  { key: "space", row: LAST + 1, column: 0, width: COLUMNS, shift: 0 }
];

/** Where the page starts. */
export const START_KEY = KEYS.findIndex(({ key }) => key === "Q");

const under = (row, column) => KEYS.findIndex((key) => key.row === row && column >= key.column && column < key.column + key.width);

/**
 * Where a press goes from [place] ({ key, column }): another place, or the side it leaves the keys by. The column stays
 * what it was on the way over the wide keys and the shorter line, so Down and Up again end where they began.
 */
export function stepOnKeys({ key, column }, direction) {
  const { row, column: start, width } = KEYS[key];
  const to = { left: [row, start - 1], right: [row, start + width], up: [row - 1, column], down: [row + 1, column] }[direction];
  const upright = direction === "up" || direction === "down";
  let next = under(...to);
  for (let at = to[1] - 1; upright && next < 0 && at >= 0; at -= 1) next = under(to[0], at);
  if (next < 0) return direction;
  return { key: next, column: upright ? column : to[1] };
}

/** What stands there once [key] was pressed after [text]. */
export function typed(text, key) {
  if (key === "delete") return [...text].slice(0, -1).join("");
  if (key === "space") return text && !text.endsWith(" ") ? `${text} ` : text;
  return text + key.toLowerCase();
}
