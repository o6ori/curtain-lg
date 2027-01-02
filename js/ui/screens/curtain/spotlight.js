/**
 * The large box under the menu with one title in it: its picture or trailer, its logo, a line about it, Play and More Info.
 * It stands above the first row, inside the rows, and so moves away with them.
 */
import { I18n } from "../../../i18n/index.js";
import { FrameTrailer } from "./frameTrailer.js";
import { loadPicture, logoAddress, spotAddress, wideAddress } from "./pictures.js";
import { nameOf, widePictureOf } from "./spotlightPick.js";
import { spotFacts } from "./titleWords.js";

const NAME_IN_LETTERS_AFTER_MS = 500;
/** On a screen of 1280 the smaller picture is large enough. */
const SMALL_SCREEN = 1280;

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

const PILLS = [
  ["play", "hero_play", "Play"],
  ["info", "curtain_more_info", "More Info"]
];

export class Spotlight {
  constructor() {
    this.node = make("cp-spot");
    this.picture = make("cp-spot-picture");
    const video = make("cp-spot-trailer");
    this.trailer = new FrameTrailer(video, (showing) => this.node.classList.toggle("playing", showing));
    const words = make("cp-spot-words");
    this.head = make("cp-spot-head");
    this.name = make("cp-spot-name");
    this.name.dir = "auto";
    this.head.append(this.name);
    this.facts = make("cp-facts cp-spot-facts");
    const pills = make("cp-spot-pills");
    this.pills = PILLS.map(([pill, key, fallback]) => {
      const node = make(`cp-spot-pill ${pill}`, I18n.t(key, {}, { fallback }));
      node.dataset.pill = pill;
      pills.append(node);
      return node;
    });
    words.append(this.head, this.facts, pills);
    this.node.append(video, this.picture, make("cp-spot-shade"), words, make("cp-spot-edge"));
    this.item = null;
    this.at = 0;
    this.mark();
  }

  get chosen() {
    return PILLS[this.at][0];
  }

  mark() {
    this.pills.forEach((pill, at) => pill.classList.toggle("on", at === this.at));
  }

  /** Left and Right between the two; they stop at the ends. */
  step(by) {
    this.choose(PILLS[this.at + by]?.[0]);
  }

  choose(pill) {
    const at = PILLS.findIndex(([name]) => name === pill);
    if (at < 0) return;
    this.at = at;
    this.mark();
  }

  /** [item] is null while it isn't known: the box stands there dark and empty. */
  show(item) {
    if (item === this.item) return;
    this.trailer.stop();
    clearTimeout(this.letters);
    this.item = item;
    this.at = 0;
    this.mark();
    this.picture.textContent = "";
    this.head.querySelector(".cp-spot-logo")?.remove();
    this.node.classList.remove("letters");
    this.node.classList.toggle("known", Boolean(item));
    this.pictured = this.logoShown = false;
    this.wide = this.logo = null;
    if (!item) return;
    this.write();
    this.load();
    this.letters = setTimeout(() => this.logoShown || this.node.classList.add("letters"), item.logo ? NAME_IN_LETTERS_AFTER_MS : 0);
  }

  /** More became known about the title. */
  update(item) {
    if (!this.item || nameOf(item) !== nameOf(this.item)) return;
    if (item !== this.item) Object.keys(item).forEach((name) => this.item[name] || (this.item[name] = item[name]));
    this.write();
    this.load();
  }

  write() {
    this.name.textContent = this.item.title;
    const facts = spotFacts(this.item).join("  •  ");
    if (this.facts.textContent !== facts) this.facts.textContent = facts;
  }

  load() {
    const { item } = this;
    const wide = widePictureOf(item);
    if (wide && !this.wide) {
      this.wide = wide;
      const small = globalThis.innerWidth <= SMALL_SCREEN;
      void loadPicture(small ? wideAddress(wide) : spotAddress(wide))
        .then((image) => image || loadPicture(wideAddress(wide)))
        .then((image) => {
          if (!image || this.item !== item) return;
          image.className = "cp-wide cp-spot-wide";
          this.picture.append(image);
          this.pictured = true;
        });
    }
    const logo = logoAddress(item.logo);
    if (logo && !this.logo) {
      this.logo = logo;
      void loadPicture(logo).then((image) => {
        if (!image || this.item !== item) return;
        image.className = "cp-spot-logo";
        this.head.append(image);
        this.logoShown = true;
        this.node.classList.remove("letters");
      });
    }
  }

  /** Everything that is known to come has come. */
  get complete() {
    return Boolean(this.item) && this.pictured && (this.logoShown || !this.item.logo);
  }

  clear() {
    clearTimeout(this.letters);
    this.trailer.stop();
  }
}
