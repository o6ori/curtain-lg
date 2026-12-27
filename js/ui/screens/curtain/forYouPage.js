/**
 * For you, as ScoutScreen.kt lays it out: what to watch across the top, a title over the whole page, the moods, and the
 * picks as wide tiles. What it shows is worked out by the shared code; this file draws it and passes presses on.
 */
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { backFromMenu, openMenuPage, openTitle } from "./openPages.js";
import { loadPicture, wideAddress } from "./pictures.js";
import { cardAfter } from "./stageGeometry.js";
import { TopMenu } from "./topMenu.js";

const DIRECTIONS = { 37: "left", 38: "up", 39: "right", 40: "down" };
const TILE_STEP = 837;
const TILES_ACROSS = 3;

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

const tileAddress = (url) => String(url || "").replace(/^(https?:\/\/image\.tmdb\.org\/t\/p\/)(?:w\d+|original)/i, "$1w780");

export const ForYouPage = {
  container: null,

  mount() {
    this.container = document.getElementById("forYou");
    this.container.style.display = "block";
    if (!this.node) this.build();
    this.container.append(this.node);
    this.open = true;
    this.menu.start();
    this.go(this.zone === "menu" ? "tabs" : this.zone);
    void SharedCore.ready().then(
      (core) => {
        if (!this.open) return;
        this.core = core;
        this.stopTelling?.();
        this.stopTelling = core.forYou((page) => this.show(page));
      },
      () => null
    );
  },

  build() {
    this.node = make("cp-page fy-page");
    this.pictures = make("fy-pictures");
    this.words = make("fy-words");
    this.hero = make("fy-hero");
    this.question = make("fy-question");
    this.tabs = make("fy-tabs");
    const view = make("fy-view");
    this.track = make("fy-track");
    view.append(this.track);
    this.menu = new TopMenu("forYou");
    this.node.append(this.pictures, make("fy-shade"), this.words, this.hero, this.question, this.tabs, view, this.menu.node);
    this.at = { words: 0, tabs: 0, tiles: 0 };
    this.zone = "tabs";
    this.tiles = [];
  },

  /** The words across the top: what to watch, then the length and family night at the right. */
  topWords(page) {
    return [...page.watch, { kind: "lengths", key: "", label: page.length, on: page.lengths.some((one, at) => at > 0 && one.on), right: true }, { ...page.family, right: true }];
  },

  show(page) {
    const before = this.page;
    this.page = page;
    this.choices(this.words, "fy-word", this.topWords(page));
    this.choices(this.tabs, "fy-tab", page.tabs);
    // The remote stays on what it was on when the tabs become others.
    if (!before || before.tabs[0].kind !== page.tabs[0].kind) this.at.tabs = 0;
    else if (this.zone !== "tabs") this.at.tabs = Math.max(0, page.tabs.findIndex((tab) => tab.on));
    this.at.tabs = Math.min(this.at.tabs, page.tabs.length - 1);
    if (this.question.textContent !== page.question) this.question.textContent = page.question;
    this.showTiles(page, before);
    this.showHero(page);
    this.mark();
  },

  choices(row, className, list) {
    const signature = JSON.stringify(list);
    if (row.cpShown === signature) return;
    row.cpShown = signature;
    row.textContent = "";
    row.append(
      ...list.map((one) => {
        const node = make(`${className}${one.on ? " on" : ""}${one.right ? " right" : ""}`, one.label);
        node.dataset.kind = one.kind;
        node.dataset.key = one.key;
        return node;
      })
    );
    const firstRight = row.querySelector(".right");
    if (firstRight) firstRight.classList.add("first");
  },

  showTiles(page, before) {
    this.node.classList.toggle("loading", page.loading);
    if (!before || before.turn !== page.turn) {
      this.at.tiles = 0;
      this.track.classList.remove("glide");
      this.track.textContent = "";
      this.tiles = page.picks.map((pick) => {
        const node = make("fy-tile");
        node.append(make("fy-tile-name", pick.title), make("fy-tile-line", pick.line));
        node.dataset.kind = "pick";
        node.dataset.key = pick.key;
        return { node, asked: false };
      });
      this.track.append(...this.tiles.map((tile) => tile.node));
    } else {
      page.picks.forEach((pick, at) => {
        const line = this.tiles[at].node.querySelector(".fy-tile-line");
        if (line.textContent !== pick.line) line.textContent = pick.line;
      });
    }
    this.fillTiles();
  },

  /** Pictures for the tiles on screen and the next ones. */
  fillTiles() {
    this.tiles.slice(Math.max(0, this.at.tiles - TILES_ACROSS), this.at.tiles + TILES_ACROSS * 2).forEach((tile) => {
      if (tile.asked) return;
      tile.asked = true;
      const pick = this.page.picks.find((one) => one.key === tile.node.dataset.key);
      void loadPicture(tileAddress(pick?.background || pick?.poster)).then((image) => {
        if (!image) return;
        image.className = "fy-tile-picture";
        tile.node.prepend(image);
      });
    });
  },

  showHero({ hero, none }) {
    const signature = JSON.stringify([hero, none]);
    if (this.hero.cpShown === signature) return;
    this.hero.cpShown = signature;
    this.hero.textContent = "";
    if (!hero) {
      this.hero.append(...none.map((text, at) => make(at ? "fy-about" : "fy-name", text)));
      return;
    }
    const name = make("fy-name", hero.title);
    name.dir = "auto";
    const about = make("fy-about", hero.about);
    about.dir = "auto";
    this.hero.append(name, make("fy-meta", hero.meta), make("fy-why", hero.why), about);
    if (hero.logo) {
      void loadPicture(hero.logo.replace(/\/t\/p\/(?:w\d+|original)\//, "/t/p/w500/")).then((image) => {
        if (!image || this.hero.cpShown !== signature) return;
        image.className = "fy-logo";
        name.replaceWith(image);
      });
    }
    this.showPicture(wideAddress(hero.background));
  },

  showPicture(url) {
    if (!url || this.picture === url) return;
    this.picture = url;
    void loadPicture(url).then((image) => {
      if (!image || this.picture !== url) return;
      image.className = "fy-picture";
      const old = [...this.pictures.children];
      this.pictures.append(image);
      // The old one goes once the new one covers it.
      void image.offsetWidth;
      image.classList.add("on");
      setTimeout(() => old.forEach((node) => node.remove()), 320);
    });
  },

  row(zone = this.zone) {
    return { words: this.words, tabs: this.tabs, tiles: this.track }[zone];
  },

  mark() {
    this.node.querySelectorAll(".fy-focus").forEach((node) => node.classList.remove("fy-focus"));
    const row = this.row();
    const node = row?.children[this.at[this.zone]];
    if (node) node.classList.add("fy-focus");
    if (this.zone === "tabs" && node) {
      // The row of moods moves only as far as the chosen one needs.
      const right = node.offsetLeft + node.offsetWidth;
      const room = this.node.offsetWidth * 0.95;
      this.tabs.style.transform = `translate3d(${-Math.max(0, right - room)}px,0,0)`;
    }
    const most = Math.max(0, this.tiles.length - TILES_ACROSS);
    this.track.style.transform = `translate3d(calc(${-Math.min(this.at.tiles, most) * TILE_STEP} * var(--cp)),0,0)`;
  },

  go(zone) {
    if (zone === "tiles" && !this.tiles.length) zone = "tabs";
    if (zone === "menu") this.menu.focus();
    else this.menu.blur();
    this.zone = zone;
    this.mark();
    if (zone === "tiles") this.tellTile();
  },

  tellTile() {
    this.fillTiles();
    const tile = this.tiles[this.at.tiles];
    if (tile) this.core?.forYouFocus("pick", tile.node.dataset.key);
  },

  tellTab() {
    const tab = this.page?.tabs[this.at.tabs];
    if (tab && ["you", "mood", "quick"].includes(tab.kind)) this.core?.forYouFocus(tab.kind, tab.key);
  },

  step(direction, held) {
    if (this.zone === "menu") {
      if (direction === "down" && !held) this.go("words");
      else if (direction === "left" || direction === "right") this.menu.step(direction === "right" ? 1 : -1);
      return;
    }
    const order = ["words", "tabs", "tiles"];
    if (direction === "up" || direction === "down") {
      if (held) return;
      const next = order.indexOf(this.zone) + (direction === "down" ? 1 : -1);
      if (next < 0) this.go("menu");
      else if (order[next]) this.go(order[next]);
      return;
    }
    const count = this.row().children.length;
    const by = direction === "right" ? 1 : -1;
    const at = this.at[this.zone];
    if (this.zone === "tiles") {
      if (this.page.loading) return;
      this.track.classList.add("glide");
      this.at.tiles = cardAfter(at, count, by, { held });
      this.mark();
      this.tellTile();
      return;
    }
    this.at[this.zone] = Math.min(count - 1, Math.max(0, at + by));
    this.mark();
    if (this.zone === "tabs" && this.at.tabs !== at) this.tellTab();
  },

  press(node) {
    const { kind, key } = node.dataset;
    if (kind === "lengths") return this.chooseLength();
    if (kind === "pick") {
      const pick = this.page.picks.find((one) => one.key === key);
      return openTitle({ ...pick, catalogType: pick.type });
    }
    if (["you", "mood", "quick"].includes(kind)) this.core?.forYouFocus(kind, key);
    else this.core?.forYouPress(kind, key);
  },

  chooseLength() {
    const { lengths, lengthTitle } = this.page;
    this.lengths = document.createElement("div");
    this.lengths.className = "fy-lengths";
    this.lengths.append(make("fy-lengths-title", lengthTitle));
    this.lengths.append(...lengths.map((one) => make(`fy-length${one.on ? " on" : ""}`, one.label)));
    this.lengthAt = Math.max(0, lengths.findIndex((one) => one.on));
    this.lengths.children[this.lengthAt + 1].classList.add("fy-focus");
    this.node.append(this.lengths);
  },

  closeLengths() {
    this.lengths?.remove();
    this.lengths = null;
  },

  onLengths(event) {
    const { lengths } = this.page;
    const by = { 38: -1, 40: 1 }[event.keyCode];
    if (by) {
      this.lengths.children[this.lengthAt + 1].classList.remove("fy-focus");
      this.lengthAt = Math.min(lengths.length - 1, Math.max(0, this.lengthAt + by));
      this.lengths.children[this.lengthAt + 1].classList.add("fy-focus");
    } else if (event.keyCode === 13 && !event.repeat) {
      const { key } = lengths[this.lengthAt];
      this.closeLengths();
      this.core?.forYouPress("length", key);
    }
  },

  onKeyDown(event) {
    const direction = DIRECTIONS[event.keyCode];
    if (!direction && event.keyCode !== 13) return;
    event.preventDefault?.();
    if (this.lengths) return this.onLengths(event);
    if (direction) return this.step(direction, Boolean(event.repeat));
    if (event.repeat) return;
    if (this.zone === "menu") {
      if (!openMenuPage(this.menu.focused, "forYou")) this.go("tabs");
      return;
    }
    const node = this.row().children[this.at[this.zone]];
    if (node) this.press(node);
  },

  onPointerSurfaceActivate(target) {
    const word = target?.closest?.(".cp-menu-item");
    if (word) return openMenuPage(word.dataset.route, "forYou");
    const node = target?.closest?.("[data-kind]");
    if (!node || !this.page) return false;
    const zone = ["words", "tabs", "tiles"].find((one) => this.row(one).contains(node));
    if (!zone) return false;
    this.at[zone] = [...this.row(zone).children].indexOf(node);
    this.go(zone);
    this.press(node);
    return true;
  },

  consumeBackRequest() {
    if (this.lengths) this.closeLengths();
    else if (this.zone === "menu") backFromMenu("forYou");
    else if (!this.core) this.go("menu");
    else {
      const { zone } = this;
      void this.core.forYouBack().then((back) => {
        if (this.open && this.zone === zone) this.go(back ? "tabs" : "menu");
      });
    }
    return true;
  },

  cleanup() {
    this.open = false;
    this.closeLengths();
    this.stopTelling?.();
    this.stopTelling = null;
    this.menu?.stop();
    this.node?.remove();
    if (this.container) this.container.style.display = "none";
  }
};
