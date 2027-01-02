/** The rows of a page next to For you (SheetRow in shared/src/lg/ScoutSheet.kt), and where the remote goes in them. */
import { titleCase } from "../../../core/text/titleCase.js";
import { I18n } from "../../../i18n/index.js";
import { loadPicture, posterAddress } from "./pictures.js";

const TILE = /^(https?:\/\/image\.tmdb\.org\/t\/p\/)(?:w\d+|original)/i;
const ADDRESS = {
  wide: (url) => String(url || "").replace(TILE, "$1w780"),
  grid: (url) => String(url || "").replace(TILE, "$1w780"),
  posters: posterAddress,
  strip: posterAddress,
  faces: (url) => String(url || "").replace(TILE, "$1w185")
};
/** Looks whose items are one below another. */
const GRID_ACROSS = 4;

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

const nameOf = (item) => `${item.kind}:${item.key}`;

/** One row. It is drawn again only when what it shows is another; the remote stays on the item it was on. */
export class ScoutRow {
  constructor(row) {
    this.key = row.key;
    this.node = make("sc-row");
    this.label = make("sc-label");
    this.items = make("sc-items");
    this.node.append(this.label, this.items);
    this.at = -1;
    this.show(row);
  }

  show(row) {
    const signature = JSON.stringify(row);
    if (signature === this.signature) return;
    this.signature = signature;
    const on = this.now;
    const sameItems = this.row && this.row.items.length === row.items.length && this.row.items.every((item, i) => nameOf(item) === nameOf(row.items[i]));
    this.row = row;
    this.node.className = `sc-row sc-${row.look}`;
    this.label.textContent = titleCase(row.label || "", I18n.getLocale());
    this.label.style.display = row.label ? "" : "none";
    if (sameItems && ADDRESS[row.look]) this.words();
    else this.draw();
    const kept = on ? row.items.findIndex((item) => nameOf(item) === nameOf(on)) : -1;
    // What changes its kind in its place, such as Play into Watch again, keeps the remote too.
    if (kept >= 0) this.at = kept;
    else if (this.at >= row.items.length) this.at = row.items.length - 1;
  }

  draw() {
    this.asked = new Set();
    this.items.textContent = "";
    this.items.append(...this.row.items.map((item) => this.make(item)));
  }

  make(item) {
    const { look } = this.row;
    const node = make(`sc-item${item.on ? " on" : ""}${item.off && item.kind ? " off" : ""}`);
    if (ADDRESS[look]) node.append(make("sc-picture"));
    const name = make("sc-name", item.label);
    name.dir = "auto";
    node.append(name, make("sc-line", item.line), make("sc-mark", item.mark));
    if (item.share >= 0) {
      const bar = make("sc-bar");
      const full = make("sc-bar-full");
      full.style.width = `${Math.round(Math.max(0.04, item.share) * 100)}%`;
      bar.append(full);
      node.append(bar);
    }
    return node;
  }

  /** The same titles with other words; their pictures stay. */
  words() {
    this.row.items.forEach((item, at) => {
      const node = this.items.children[at];
      node.classList.toggle("on", item.on);
      [["sc-name", item.label], ["sc-line", item.line], ["sc-mark", item.mark]].forEach(([one, text]) => {
        const part = node.querySelector(`.${one}`);
        if (part.textContent !== text) part.textContent = text;
      });
      if (node.cpPicture !== undefined && node.cpPicture !== item.picture) this.asked.delete(at);
    });
  }

  /** Pictures for what can be seen and what comes next. */
  fill() {
    const { look, items } = this.row;
    const address = ADDRESS[look];
    if (!address) return;
    const from = Math.max(0, this.at - 8);
    items.slice(from, from + 24).forEach((item, i) => {
      const at = from + i;
      if (this.asked.has(at) || !item.picture) return;
      this.asked.add(at);
      const node = this.items.children[at];
      node.cpPicture = item.picture;
      void loadPicture(address(item.picture)).then((image) => {
        if (image && node.cpPicture === item.picture) {
          const place = node.querySelector(".sc-picture");
          place.textContent = "";
          place.append(image);
        }
      });
    });
  }

  get now() {
    return this.row?.items[this.at];
  }

  get nowNode() {
    return this.items.children[this.at];
  }

  /** Whether the remote can go here at all. */
  get open() {
    return this.row.items.some((item) => item.kind);
  }

  /** The remote comes in: on what is chosen in a row of tabs, else where it was. */
  enter() {
    const { items, live, look } = this.row;
    const chosen = live && look === "tabs" ? items.findIndex((item) => item.on) : -1;
    if (chosen >= 0) this.at = chosen;
    if (this.at < 0 || !items[this.at]?.kind) this.at = Math.max(0, items.findIndex((item) => item.kind && !item.off));
  }

  /** Whether the remote went on by one step in [direction] within the row. */
  step(direction) {
    const { items, look } = this.row;
    const across = look === "grid" ? GRID_ACROSS : items.length;
    let to = this.at;
    if (direction === "left" && this.at % across > 0) to -= 1;
    if (direction === "right" && this.at % across < across - 1) to += 1;
    if (look === "grid" && direction === "up") to -= across;
    if (look === "grid" && direction === "down")
      to = Math.floor(this.at / across) < Math.floor((items.length - 1) / across) ? Math.min(items.length - 1, this.at + across) : this.at;
    if (to === this.at || !items[to]?.kind) return false;
    this.at = to;
    return true;
  }

  /** The row moves only as far as the item the remote is on needs. */
  slide(width, edge) {
    if (this.row.look === "grid") return;
    const node = this.nowNode;
    const full = this.items.scrollWidth;
    const most = Math.max(0, full - width + edge);
    let x = this.x || 0;
    if (node) {
      const left = node.offsetLeft;
      const right = left + node.offsetWidth;
      if (right - x > width - edge * 2) x = right - width + edge * 2;
      if (left - x < edge) x = left - edge;
    }
    this.x = Math.max(0, Math.min(most, x));
    this.items.style.transform = `translate3d(${-this.x}px,0,0)`;
  }
}
