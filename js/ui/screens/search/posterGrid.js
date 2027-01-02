/** Posters side by side that move up and down under a title. Only the rows near the chosen one exist. */
import { loadPicture, posterAddress } from "../curtain/pictures.js";

const STEP_X = 413.33;
const STEP_Y = 604;
const ROWS_BEFORE = 1;
const ROWS_AFTER = 3;
/** What the screen shows from the chosen row on; the others are made when nothing waits for them. */
const ROWS_SEEN = 2;

/** Longer than the posters glide. */
const REST_MS = 260;

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

export class PosterGrid {
  /** [across] is how many stand side by side, [score] gives the text of a title's mark, [watched] whether it was seen. */
  constructor({ across = 4, score, watched }) {
    this.across = across;
    this.score = score;
    this.watched = watched;
    this.node = make("sr-wall");
    this.track = make("sr-track");
    this.node.append(this.track);
    this.items = [];
    this.cards = new Map();
    this.at = 0;
    this.focused = false;
  }

  get item() {
    return this.items[this.at] || null;
  }

  /** New titles; the chosen one stays chosen when it is still there and the remote is on it. */
  set(items) {
    const chosen = this.focused && this.item;
    const kept = chosen ? items.findIndex((item) => item.id === chosen.id && item.type === chosen.type) : 0;
    this.items = items;
    this.at = kept >= 0 ? kept : Math.min(this.at, Math.max(0, items.length - 1));
    this.draw();
  }

  /** "left" or "up" when the press leaves the posters, otherwise nothing. */
  press(direction) {
    const column = this.at % this.across;
    if (direction === "left" && !column) return "left";
    if (direction === "up" && this.at < this.across) return "up";
    const last = this.items.length - 1;
    if (direction === "left") this.at -= 1;
    else if (direction === "right" && column < this.across - 1) this.at = Math.min(last, this.at + 1);
    else if (direction === "up") this.at -= this.across;
    else if (direction === "down" && Math.floor(this.at / this.across) < Math.floor(last / this.across)) this.at = Math.min(last, this.at + this.across);
    this.draw();
    return null;
  }

  focus(focused) {
    this.focused = focused;
    this.draw();
  }

  chooseNode(node) {
    for (const [at, card] of this.cards) if (card.node === node) return (this.at = at), true;
    return false;
  }

  draw() {
    const row = Math.floor(this.at / this.across);
    const first = Math.max(0, (row - ROWS_BEFORE) * this.across);
    const last = Math.min(this.items.length, (row + ROWS_AFTER) * this.across);
    for (const [at, card] of this.cards) {
      if (at >= first && at < last && this.items[at] && this.look(card.item) === this.look(this.items[at])) {
        card.item = this.items[at];
        continue;
      }
      card.node.remove();
      this.cards.delete(at);
    }
    const seen = Math.min(last, (row + ROWS_SEEN) * this.across);
    for (let at = first; at < seen; at += 1) if (!this.cards.has(at)) this.build(at);
    clearTimeout(this.making);
    if (seen < last) this.making = setTimeout(() => this.makeUnseen(seen, last), REST_MS);
    for (const [at, card] of this.cards) card.node.classList.toggle("sr-focus", this.focused && at === this.at);
    this.track.style.transform = `translate3d(0,calc(${-row * STEP_Y} * var(--cp)),0)`;
  }

  /** All a card shows of a title: the same titles come in again with every row that loads. */
  look(item) {
    return [item.id, item.type, item.title, item.poster, this.score(item), this.watched(item)].join("|");
  }

  makeUnseen(from, to) {
    for (let at = from; at < to; at += 1) if (!this.cards.has(at)) this.build(at);
  }

  build(at) {
    const item = this.items[at];
    const node = make("sr-card");
    node.style.transform = `translate3d(calc(${(at % this.across) * STEP_X} * var(--cp)),calc(${Math.floor(at / this.across) * STEP_Y} * var(--cp)),0)`;
    node.append(make("cp-card-name", item.title));
    const score = this.score(item);
    if (score) {
      const mark = make("sr-score");
      mark.append(make("sr-imdb", "IMDb"), make("sr-number", score));
      node.append(mark);
    }
    if (this.watched(item)) node.append(make("cp-watched", "✓"));
    void loadPicture(posterAddress(item.poster)).then((image) => {
      if (!image) return;
      image.className = "cp-poster";
      node.prepend(image);
      node.classList.add("drawn");
    });
    this.cards.set(at, { item, node });
    this.track.append(node);
  }

  /** What was seen became known. */
  mark() {
    for (const { item, node } of this.cards.values()) {
      const mark = node.querySelector(".cp-watched");
      if (this.watched(item) === Boolean(mark)) continue;
      if (mark) mark.remove();
      else node.append(make("cp-watched", "✓"));
    }
  }
}
