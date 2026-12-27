/** Where everything on the Sports page stands, in half dp, the screen being 2560 of them wide, taken from the Fire TV app. */
const GAP = 24;
const HEIGHT = { chips: 72, note: 36, large: 276, row: 243, empty: 420 };
export const CARD_STEP = 372;
export const CARDS_ACROSS = 6;

/** What the page shows from top to bottom, with where each part starts; only those with [stops] take the remote. */
export function sportsLines(page) {
  const lines = [{ key: "chips", kind: "chips" }];
  const note = (key, text) => text && lines.push({ key, kind: "note", text });
  // With no games at all the reason must not hide under all that the links offer.
  const noGames = page.problem && !page.sports.length;
  if (noGames) note("problem", page.problem);
  note("not", page.notPlaying);
  if (page.featured.length) lines.push({ key: "large", kind: "large" });
  page.rows.forEach((row) => lines.push({ key: `row:${row.key}`, kind: "row", row }));
  if (page.rows.length) note("hint", page.hint);
  else lines.push({ key: "empty", kind: "empty" });
  if (!noGames) note("problem", page.problem);
  page.after.forEach((text, at) => note(`after:${at}`, text));
  let top = 0;
  return lines.map((line) => {
    const placed = {
      ...line,
      top,
      height: HEIGHT[line.kind],
      stops: ["chips", "large", "row"].includes(line.kind)
    };
    top += placed.height + GAP;
    return placed;
  });
}

/** The next line in that direction that takes the remote, or null. */
export function lineAfter(lines, key, by) {
  for (let at = lines.findIndex((line) => line.key === key) + by; lines[at]; at += by)
    if (lines[at].stops) return lines[at];
  return null;
}

/** How far the page is moved up: as little as shows the whole of the chosen line and, below it, the start of the next. */
export function scrollFor(lines, key, room) {
  const at = lines.findIndex((line) => line.key === key);
  if (at < 1) return 0;
  const last = lines[lines.length - 1];
  const most = Math.max(0, last.top + last.height + GAP * 2 - room);
  const before = lineAfter(lines, key, -1);
  // The chips stay in sight while the first thing below them is chosen.
  const from = before?.kind === "chips" ? 0 : lines[at].top - GAP;
  return Math.min(most, Math.max(0, from));
}
