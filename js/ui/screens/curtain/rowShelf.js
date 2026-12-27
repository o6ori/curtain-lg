/**
 * The rows all of Curtain's pages are made of: which there are and in which order, and their titles. It doesn't know
 * where rows come from; curtainRows.js tells it. Rows are read when a page comes near them, a few at a time.
 */
const AT_ONCE = 3;
const AGAIN_AFTER_MS = 60_000;

export class RowShelf {
  /** [read](row, skip) resolves with { items, hasMore, nextSkip }; [changed] is told when a page may look different. */
  constructor({ read, changed, now = () => Date.now() }) {
    this.read = read;
    this.changed = changed;
    this.now = now;
    this.rows = new Map();
    this.order = [];
    this.waiting = [];
    this.running = 0;
  }

  /** The rows there are now, in order. What was read already stays. */
  set(list) {
    const rows = new Map();
    for (const next of list) {
      const known = this.rows.get(next.key);
      rows.set(next.key, known ? Object.assign(known, next, next.items ? { items: next.items } : null) : { items: [], state: next.items ? "ready" : "unread", ...next });
    }
    this.rows = rows;
    this.order = list.map((row) => row.key);
    this.changed();
  }

  all() {
    return this.order.map((key) => this.rows.get(key));
  }

  need(keys) {
    for (const key of keys) {
      const row = this.rows.get(key);
      if (!row) continue;
      const again = row.state === "failed" && this.now() - row.failedAt > AGAIN_AFTER_MS;
      if (row.state === "unread" || again) this.ask(row, 0);
    }
  }

  more(key) {
    const row = this.rows.get(key);
    if (row?.state === "ready" && row.hasMore) this.ask(row, row.nextSkip);
  }

  /** The row's titles are out of date; what is shown stays until the new ones are there. */
  renew(match) {
    this.all().filter((row) => match(row) && row.state !== "unread" && row.state !== "asked").forEach((row) => this.ask(row, 0));
  }

  /** Somebody else is watching: nothing that was read counts any more. */
  forget() {
    this.waiting = [];
    this.rows = new Map([...this.rows].map(([key, row]) => [key, { ...row, items: row.tiles ? row.items : [], state: row.tiles ? "ready" : "unread" }]));
    this.changed();
  }

  ask(row, skip) {
    row.state = "asked";
    this.waiting.push([row, skip]);
    this.next();
  }

  next() {
    while (this.running < AT_ONCE && this.waiting.length) {
      const [row, skip] = this.waiting.shift();
      if (this.rows.get(row.key) !== row) continue;
      this.running += 1;
      Promise.resolve()
        .then(() => this.read(row, skip))
        .then(
          (page) => this.fill(row, skip, page || { items: [] }),
          () => {
            row.state = row.items.length ? "ready" : "failed";
            if (row.items.length) row.hasMore = false;
            row.failedAt = this.now();
          }
        )
        .then(() => {
          this.running -= 1;
          this.changed();
          this.next();
        });
    }
  }

  fill(row, skip, page) {
    const known = new Set(skip ? row.items.map((item) => `${item.type}:${item.id}`) : []);
    const fresh = page.items.filter((item) => {
      const key = `${item.type}:${item.id}`;
      return !known.has(key) && known.add(key);
    });
    row.items = skip ? row.items.concat(fresh) : fresh;
    row.hasMore = Boolean(page.hasMore && fresh.length);
    row.nextSkip = page.nextSkip || 0;
    row.state = "ready";
  }
}

/** Add-ons often name their film and show lists alike. Such rows say which one they are; on a page of one kind they don't. */
export function withTypesOnSharedTitles(rows, movies, shows) {
  const kinds = new Map();
  const name = (row) => row.title.trim().toLowerCase();
  for (const row of rows) if (row.type) kinds.set(name(row), (kinds.get(name(row)) || new Set()).add(row.type));
  return rows.map((row) => {
    const type = { movie: movies, series: shows }[row.type];
    return type && kinds.get(name(row)).size > 1 ? { ...row, title: `${row.title} · ${type}`, titleOnItsPage: row.title } : row;
  });
}
