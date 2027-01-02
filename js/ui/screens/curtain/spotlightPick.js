/** Which title gets a page's spotlight: out of the first lists of the page, with a wide picture, not seen yet and not shown lately. */

const ROWS = 4;
const TITLES = 12;
const NOT_LISTS = new Set(["continue_watching"]);

export const nameOf = (item) => `${item.type}:${item.id}`;
export const widePictureOf = (item) => item.background || item.landscapePoster || "";

/** Every title that could have it. The lists the page is still waiting for don't count. */
export function candidates(rows) {
  const lists = rows.filter((row) => !NOT_LISTS.has(row.key)).map((row) => row.items.filter((item) => item.type !== "folder" && !item.entry));
  const found = new Map();
  lists.filter((items) => items.length).slice(0, ROWS).forEach((items) => items.slice(0, TITLES).forEach((item) => found.has(nameOf(item)) || found.set(nameOf(item), item)));
  return [...found.values()];
}

/**
 * [recent] are the names shown lately, the last one last; [taken] those of the other pages; [seen] says whether the viewer
 * knows a title. When all were shown lately, the one longest ago is next. Null without a title that has a wide picture.
 */
export function pick(rows, { recent = [], taken = [], seen = () => false, random = Math.random } = {}) {
  const pictured = candidates(rows).filter((item) => widePictureOf(item) && !taken.includes(nameOf(item)));
  const fresh = pictured.filter((item) => !seen(item));
  const open = fresh.length ? fresh : pictured;
  if (!open.length) return null;
  const unshown = open.filter((item) => !recent.includes(nameOf(item)));
  if (unshown.length) return unshown[Math.floor(random() * unshown.length)];
  return open.reduce((best, item) => (recent.lastIndexOf(nameOf(item)) < recent.lastIndexOf(nameOf(best)) ? item : best));
}
