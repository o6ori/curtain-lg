/**
 * The rows of a Curtain page. Everything moves by transform alone, with transitions the TV's graphics chip carries out,
 * so script that runs late doesn't show. Only the cards near the chosen one exist.
 */
import { loadPicture, posterAddress } from "./pictures.js";
import { cardAfter, cardAt, cardsNear, rowAfter, rowAt, rowsAt, trackAt } from "./stageGeometry.js";
import { TitleFrame, ownerOf } from "./titleFrame.js";

const REST_MS = 220;
const HELD_STEP_MS = 95;
/** On screen are the chosen row and the one after it; the one before slides out. */
const ROWS_SEEN = [1, 1];
/** Made while nothing moves, so that a press finds them there. */
const ROWS_READY = [1, 2];

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

/** Written out in pixels: a --cp to look up at every step costs more than the step. */
const place = (node, axis, at) => {
  if (node.cpAt === at) return;
  node.cpAt = at;
  const px = Math.round(at * (globalThis.innerWidth / 2560) * 100) / 100;
  node.style.transform = axis === "x" ? `translate3d(${px}px,0,0)` : `translate3d(0,${px}px,0)`;
};

export class RowStage {
  /** [onRest] is told the chosen row and card once the page stands still; [onNeed] which rows should be read. */
  constructor({ onRest, onNeed, onMore }) {
    this.onRest = onRest;
    this.onNeed = onNeed;
    this.onMore = onMore;
    this.node = make("cp-stage");
    this.view = make("cp-view");
    this.list = make("cp-rows");
    this.frame = new TitleFrame();
    this.view.append(this.list);
    this.node.append(this.view, this.frame.node, this.frame.details);
    this.rows = [];
    this.chosen = new Map();
    this.selected = 0;
    this.built = new Map();
    this.timer = null;
    this.steppedAt = 0;
    this.waiting = null;
    this.toMake = null;
  }

  get row() {
    return this.rows[this.selected] || null;
  }

  get card() {
    return this.row ? Math.min(this.chosen.get(this.row.key) || 0, Math.max(0, this.row.items.length - 1)) : 0;
  }

  get item() {
    return this.row?.items[this.card] || null;
  }

  get moving() {
    return this.timer != null;
  }

  /** New rows wait until the page stands still, and the chosen title stays chosen wherever its row went. */
  setRows(rows) {
    if (this.moving) {
      this.waiting = rows;
      return;
    }
    this.waiting = null;
    const key = this.row?.key;
    const title = this.item && ownerOf(this.item);
    this.rows = rows;
    const same = rows.findIndex((row) => row.key === key);
    // Before anyone moved, the page starts at whatever comes to stand at its top.
    this.selected = this.touched && same >= 0 ? same : Math.min(this.touched ? this.selected : 0, Math.max(0, rows.length - 1));
    if (this.touched && title && this.row?.key === key) {
      const at = this.row.items.findIndex((item) => ownerOf(item) === title);
      if (at >= 0) this.chosen.set(key, at);
    }
    this.draw(false);
    this.rest();
  }

  /** The pointer's choice: the page goes to the card it clicked. */
  chooseNode(node) {
    for (const [key, built] of this.built) {
      for (const [index, card] of built.cards) {
        if (card.node !== node || card.placeholder) continue;
        this.selected = this.rows.findIndex((row) => row.key === key);
        this.chosen.set(key, index);
        this.moved();
        return true;
      }
    }
    return false;
  }

  /** A press on the remote: true when something moved. */
  press(direction, held) {
    if (!this.row) return false;
    const now = Date.now();
    if (held && now - this.steppedAt < HELD_STEP_MS) return true;
    const before = this.selected;
    if (direction === "up" || direction === "down") {
      this.selected = rowAfter(this.selected, this.rows.length, direction === "down" ? 1 : -1);
      if (this.selected === before) return false;
    } else {
      const count = this.row.items.length;
      const next = cardAfter(this.card, count, direction === "right" ? 1 : -1, { held, more: this.row.hasMore });
      if (next === this.card) return direction === "left" ? false : true;
      this.chosen.set(this.row.key, next);
    }
    this.moved();
    return true;
  }

  moved() {
    this.steppedAt = Date.now();
    this.touched = true;
    clearTimeout(this.timer);
    clearTimeout(this.toMake);
    this.draw(true);
    this.timer = setTimeout(() => {
      this.timer = null;
      if (this.waiting) this.setRows(this.waiting);
      else this.rest();
    }, REST_MS + 60);
  }

  draw(glide) {
    this.list.classList.toggle("glide", glide);
    this.node.classList.toggle("empty", !this.row);
    place(this.list, "y", rowsAt(this.selected));
    const [first, last] = cardsNear(this.selected, this.rows.length, ...ROWS_SEEN);
    for (let at = first; at <= last; at += 1) this.drawRow(at, 2, 5);
    // Rows out of sight only have to stand right for the next step.
    for (const [key, built] of this.built) {
      const at = this.rows.findIndex((row) => row.key === key);
      if (at > last || (at >= 0 && at < first)) place(built.node, "y", rowAt(at, this.selected));
    }
    this.frame.show(this.item);
  }

  drawRow(at, before, after) {
    const row = this.rows[at];
    let built = this.built.get(row.key);
    if (!built) {
      built = { node: make("cp-row"), title: make("cp-row-title"), track: make("cp-track"), cards: new Map() };
      built.title.dir = "auto";
      built.node.append(built.title, built.track);
      this.built.set(row.key, built);
      place(built.node, "y", rowAt(at, this.selected));
      this.list.append(built.node);
    }
    if (built.title.textContent !== row.title) built.title.textContent = row.title;
    const open = at === this.selected;
    const chosen = Math.min(this.chosen.get(row.key) || 0, Math.max(0, row.items.length - 1));
    place(built.node, "y", rowAt(at, this.selected));
    place(built.track, "x", trackAt(chosen));
    if (built.items !== row.items) {
      // Titles that stayed where they were keep their cards.
      for (const [index, card] of built.cards) {
        if (row.items[index] && ownerOf(row.items[index]) === card.owner && !card.placeholder) continue;
        card.node.remove();
        built.cards.delete(index);
      }
      built.items = row.items;
    }
    if (!row.items.length) {
      for (let index = 0; index < 6; index += 1) this.placeholder(built, index, open);
      return;
    }
    const [first, last] = cardsNear(chosen, row.items.length, before, after);
    for (let index = first; index <= last; index += 1) if (!built.cards.has(index)) this.buildCard(built, row, index, chosen, open);
    for (const [index, card] of built.cards) place(card.node, "x", cardAt(index, chosen, open));
  }

  placeholder(built, index, open) {
    let card = built.cards.get(index);
    if (!card) {
      card = { node: make("cp-card waiting"), owner: null, placeholder: true };
      built.cards.set(index, card);
      built.track.append(card.node);
    }
    place(card.node, "x", cardAt(index, 0, open));
  }

  buildCard(built, row, index, chosen, open) {
    const item = row.items[index];
    const card = { node: make("cp-card"), owner: ownerOf(item) };
    const poster = posterAddress(item.poster);
    card.node.append(make("cp-card-name", item.title));
    if (row.ranked) card.node.append(make("cp-rank", String(index + 1)));
    if (item.label) card.node.append(make("cp-label", item.label));
    if (item.progress > 0) {
      const bar = make("cp-progress");
      bar.style.transform = `scaleX(${Math.min(1, item.progress)})`;
      card.node.append(bar);
    }
    if (item.watched) card.node.append(make("cp-watched", "✓"));
    void loadPicture(poster).then((image) => {
      if (!image) return;
      image.className = "cp-poster";
      card.node.prepend(image);
      card.node.classList.add("drawn");
    });
    place(card.node, "x", cardAt(index, chosen, open));
    built.cards.set(index, card);
    built.track.append(card.node);
  }

  /** What can wait until nothing moves: cards and pictures for the next presses, and taking away those far off. */
  rest() {
    clearTimeout(this.toMake);
    if (!this.rows.length) return;
    const [first, last] = cardsNear(this.selected, this.rows.length, ...ROWS_READY);
    const near = new Set(this.rows.slice(first, last + 1).map((row) => row.key));
    this.make(this.rows.map((row, at) => at).slice(first, last + 1).sort((one, other) => Math.abs(one - this.selected) - Math.abs(other - this.selected)));
    for (const [key, built] of this.built) {
      if (!near.has(key)) {
        built.node.remove();
        this.built.delete(key);
        continue;
      }
      const chosen = this.chosen.get(key) || 0;
      for (const [index, card] of built.cards) {
        if (Math.abs(index - chosen) <= 14) continue;
        card.node.remove();
        built.cards.delete(index);
      }
    }
    this.onNeed?.(this.rows.slice(this.selected, this.selected + 6).map((row) => row.key));
    const { row, card, item } = this;
    if (row?.hasMore && row.items.length - card < 12) this.onMore?.(row.key);
    if (!item) return;
    this.frame.prepare(this.neighbours());
    this.onRest?.(item, row);
  }

  /** One row after the other, so that a press never waits for more than one. */
  make([at, ...others]) {
    if (!this.rows[at]) return;
    this.drawRow(at, 3, 9);
    if (others.length) this.toMake = setTimeout(() => this.make(others), 0);
  }

  /** The titles one press away: next, previous, and the ones below and above. */
  neighbours() {
    const at = (row) => row?.items[Math.min(this.chosen.get(row.key) || 0, row.items.length - 1)];
    const { row, card } = this;
    return [row.items[card + 1] || (row.items.length > 1 ? row.items[0] : null), at(this.rows[this.selected + 1]), row.items[card - 1], at(this.rows[this.selected - 1])].filter(Boolean);
  }

  /** More became known about a title that is on the page. */
  update(item) {
    this.frame.update(item);
  }

  destroy() {
    clearTimeout(this.timer);
    clearTimeout(this.toMake);
    this.timer = null;
    this.frame.clear();
    this.node.remove();
  }
}
