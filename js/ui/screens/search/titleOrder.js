/** Titles from many rows as one list without doubles. */
const plain = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const same = (item) => `${item.type}:${item.id}`;
const named = (item) => (item.releaseInfo ? `${item.type}:${plain(item.title)}:${String(item.releaseInfo).slice(0, 4)}` : same(item));

/** The first title of every row, then the second of every row, and so on. */
export function mixed(rows) {
  const seen = new Set();
  const list = [];
  for (let at = 0; rows.some((row) => at < row.length); at += 1) {
    for (const row of rows) {
      const item = row[at];
      if (!item || seen.has(same(item)) || seen.has(named(item))) continue;
      seen.add(same(item)).add(named(item));
      list.push(item);
    }
  }
  return list;
}

function distance(title, words) {
  const name = plain(title);
  if (name === words) return 0;
  if (name.startsWith(`${words} `) || name.startsWith(`${words}:`)) return 1;
  if (name.startsWith(words)) return 2;
  if (name.includes(` ${words}`)) return 3;
  return name.includes(words) ? 4 : 5;
}

/** What was found for [query], best match first. When nothing is named like it, the rows keep the order they came in. */
export function bestFirst(rows, query) {
  const words = plain(query);
  const list = mixed(rows).map((item, at) => ({ item, at, far: distance(item.title, words) }));
  if (list.every(({ far }) => far === 5)) return mixed([rows.flat()]);
  return list.sort((one, other) => one.far - other.far || one.at - other.at).map(({ item }) => item);
}
