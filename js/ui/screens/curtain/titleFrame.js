/**
 * The wide frame and the details under it. Every title has a sheet of its own (picture, logo, words). The sheets of the
 * titles a press can go to are made while the page stands still, so a press only makes one visible and another not.
 */
import { cssPicture, loadPicture, logoAddress, posterAddress, wideAddress } from "./pictures.js";
import { FrameTrailer } from "./frameTrailer.js";
import { titleWords } from "./titleWords.js";

const LOAD_AFTER_MS = 60;
const NAME_IN_LETTERS_AFTER_MS = 500;
const MOST_SHEETS = 9;

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

export const ownerOf = (item) => `${item.type}:${item.id}:${item.videoId || ""}`;

export class TitleFrame {
  constructor() {
    this.node = make("cp-frame");
    this.pictures = make("cp-frame-pictures");
    this.words = make("cp-frame-words");
    const video = make("cp-frame-trailer");
    this.trailer = new FrameTrailer(video, (showing) => this.node.classList.toggle("playing", showing));
    this.node.append(video, this.pictures, this.words, make("cp-frame-edge"));
    this.details = make("cp-details");
    this.sheets = new Map();
    this.shown = null;
    this.timer = null;
  }

  /** Shows [item] at once; its picture is loaded only once the key isn't held any more. */
  show(item) {
    clearTimeout(this.timer);
    const owner = item ? ownerOf(item) : null;
    if (owner === this.shown) return;
    this.trailer.stop();
    const before = this.sheets.get(this.shown);
    if (before) this.turn(before, false);
    this.shown = owner;
    if (!item) return;
    const sheet = this.sheet(item);
    this.sheets.delete(owner);
    this.sheets.set(owner, sheet);
    this.turn(sheet, true);
    this.timer = setTimeout(() => this.load(sheet), LOAD_AFTER_MS);
  }

  /** Makes the sheets of titles a press can go to. Only while nothing moves. */
  prepare(items) {
    items.forEach((item) => this.load(this.sheet(item)));
    const keep = new Set([this.shown, ...items.map(ownerOf)]);
    for (const [owner, sheet] of this.sheets) {
      if (this.sheets.size <= MOST_SHEETS) break;
      if (!keep.has(owner)) this.drop(owner, sheet);
    }
  }

  /** More became known about a title. */
  update(item) {
    const sheet = this.sheets.get(ownerOf(item));
    if (!sheet) return;
    sheet.item = item;
    this.write(sheet);
    if (sheet.loading) this.load(sheet, true);
  }

  drop(owner, sheet) {
    [sheet.picture, sheet.words, sheet.details].forEach((node) => node.remove());
    this.sheets.delete(owner);
  }

  clear() {
    clearTimeout(this.timer);
    this.trailer.stop();
    this.shown = null;
    for (const [owner, sheet] of this.sheets) this.drop(owner, sheet);
  }

  turn(sheet, on) {
    [sheet.picture, sheet.words, sheet.details].forEach((node) => node.classList.toggle("on", on));
    clearTimeout(sheet.lettersTimer);
    if (on && !sheet.logoShown) {
      sheet.lettersTimer = setTimeout(() => sheet.words.classList.add("letters"), sheet.item.logo ? NAME_IN_LETTERS_AFTER_MS : 0);
    }
  }

  sheet(item) {
    const owner = ownerOf(item);
    const existing = this.sheets.get(owner);
    if (existing) return existing;
    const sheet = { item, picture: make("cp-picture"), words: make("cp-title"), details: make("cp-details-sheet"), loading: false };
    const poster = posterAddress(item.poster);
    // The poster stands in until the wide picture is there; the row below already has it.
    sheet.picture.style.backgroundImage = cssPicture(poster);
    this.write(sheet);
    this.pictures.append(sheet.picture);
    this.words.append(sheet.words);
    this.details.append(sheet.details);
    this.sheets.set(owner, sheet);
    return sheet;
  }

  write(sheet) {
    const { item, details, words } = sheet;
    const said = titleWords(item);
    const signature = JSON.stringify([said, item.title, item.progress]);
    if (sheet.signature === signature) return;
    sheet.signature = signature;
    if (!sheet.name) {
      sheet.name = make("cp-name");
      sheet.bar = make("cp-frame-progress");
      words.append(sheet.name, sheet.bar);
    }
    sheet.name.textContent = item.title;
    sheet.name.dir = "auto";
    sheet.bar.style.transform = `scaleX(${Math.min(1, Math.max(0, item.progress || 0))})`;
    const lines = [make("cp-facts", said.facts.join("  •  "))];
    if (said.reason) lines.push(make("cp-reason", said.reason));
    if (said.badges.length || said.imdb) {
      const line = make("cp-badges");
      if (said.badges.length) line.append(make("cp-badge", said.badges.join("  |  ")));
      if (said.imdb) line.append(make("cp-imdb", "IMDb"), make("cp-score", said.imdb));
      lines.push(line);
    }
    if (said.about) {
      const about = make(`cp-about${said.reason ? " one" : ""}`, said.about);
      about.dir = "auto";
      lines.push(about);
    }
    // Chromium 68 has no replaceChildren.
    details.textContent = "";
    details.append(...lines);
  }

  load(sheet, again = false) {
    if (sheet.loading && !again) return;
    sheet.loading = true;
    const { item } = sheet;
    const wide = wideAddress(item.background || item.landscapePoster);
    if (wide && sheet.wide !== wide && !sheet.pictureShown) {
      sheet.wide = wide;
      void loadPicture(wide).then((image) => {
        if (!image || sheet.pictureShown || image.naturalWidth <= image.naturalHeight) return;
        sheet.pictureShown = true;
        image.className = "cp-wide";
        sheet.picture.append(image);
      });
    }
    const logo = logoAddress(item.logo);
    if (logo && sheet.logo !== logo && !sheet.logoShown) {
      sheet.logo = logo;
      void loadPicture(logo).then((image) => {
        if (!image || sheet.logoShown) return;
        sheet.logoShown = true;
        clearTimeout(sheet.lettersTimer);
        image.className = "cp-logo";
        sheet.words.classList.remove("letters");
        sheet.words.append(image);
      });
    }
  }
}
