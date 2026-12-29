/**
 * For you, as ScoutScreen.kt lays it out: what to watch across the top, a title over the whole page, the moods, and the
 * picks as wide tiles. What it shows is worked out by the shared code; this file draws it and passes presses on.
 */
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { progressOf, watchedOf } from "../../../core/shared/sharedShapes.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { WatchProgressStore } from "../../../data/local/watchProgressStore.js";
import { WatchedItemsStore } from "../../../data/local/watchedItemsStore.js";
import { I18n } from "../../../i18n/index.js";
import { askPin } from "../../components/pinDialog.js";
import { PosterOptionsDialogController } from "../../components/posterOptionsMenu.js";
import { park, unpark } from "../../navigation/parked.js";
import { Router } from "../../navigation/routerState.js";
import { ChoiceBox } from "./boxes.js";
import { backFromMenu, openMenuPage, openTitle } from "./openPages.js";
import { loadPicture, wideAddress } from "./pictures.js";
import { cardAfter } from "./stageGeometry.js";
import { TopMenu } from "./topMenu.js";

const DIRECTIONS = { 37: "left", 38: "up", 39: "right", 40: "down" };
const TILE_STEP = 837;
const TILES_ACROSS = 3;
/** Holding OK this long opens the menu of a title. */
const HOLD_MS = 500;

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
    this.forgetOthers();
    if (!this.node) this.build();
    if (this.node.parentNode !== this.container) this.container.append(this.node);
    unpark(this.container);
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

  /** Another profile gets nothing to see of the one before. */
  forgetOthers() {
    const profile = ProfileManager.getActiveProfileId();
    if (this.node && this.builtFor !== profile) {
      this.stopTelling?.();
      this.stopTelling = null;
      this.node.remove();
      this.node = null;
      this.page = null;
    }
    this.builtFor = profile;
  },

  /** Built beside the screen with its first picks, before anyone goes there. */
  async prepare() {
    this.forgetOthers();
    if (this.node) return;
    const core = await SharedCore.ready().catch(() => null);
    if (!core || this.node) return;
    this.container = document.getElementById("forYou");
    this.build();
    this.container.append(this.node);
    park(this.container);
    this.stopTelling = core.forYou((page) => {
      this.show(page);
      if (page.loading || this.open) return;
      // The page itself listens again when it is opened.
      setTimeout(() => {
        if (this.open) return;
        this.stopTelling?.();
        this.stopTelling = null;
      }, 0);
    });
  },

  build() {
    this.node = make("cp-page fy-page");
    this.pictures = make("fy-pictures");
    this.words = make("fy-words");
    this.hero = make("fy-hero");
    this.line = make("fy-question");
    this.question = make("fy-question-text");
    this.ask = make("fy-ask");
    this.ask.dataset.kind = "ask";
    this.line.append(this.question, this.ask);
    this.tabs = make("fy-tabs");
    const view = make("fy-view");
    this.track = make("fy-track");
    view.append(this.track);
    this.menu = new TopMenu("forYou");
    this.node.append(this.pictures, make("fy-shade"), this.words, this.hero, this.line, this.tabs, view, this.menu.node);
    this.at = { words: 0, ask: 0, tabs: 0, tiles: 0 };
    this.zone = "tabs";
    this.tiles = [];
  },

  /** The words across the top: what to watch and the pages next to this one, then the length, the taste and who watches at the right. */
  topWords(page) {
    return [
      ...page.watch,
      ...page.pages,
      { kind: "lengths", key: "", label: page.length, on: page.lengths.some((one, at) => at > 0 && one.on), right: true },
      { kind: "page", key: "taste", label: page.taste, right: true },
      { kind: "everyone", key: "", label: page.who, on: page.whoOn, right: true }
    ];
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
    this.at.words = Math.min(this.at.words, this.words.children.length - 1);
    this.ask.textContent = page.ask;
    this.ask.style.display = page.ask ? "" : "none";
    if (this.zone === "ask" && !page.ask) this.zone = "tabs";
    if (this.people) this.people.show(this.everyone());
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
    this.showSave(page);
    this.fillTiles();
  },

  /** The last tile keeps the question as a row of Home. */
  showSave({ save }) {
    if (save && !this.saveTile) {
      this.saveTile = make("fy-tile fy-save");
      this.saveTile.append(make("fy-tile-name"));
      this.saveTile.dataset.kind = "save";
      this.saveTile.dataset.key = "";
    }
    if (save) {
      this.saveTile.firstChild.textContent = save.label;
      if (this.track.lastChild !== this.saveTile) this.track.append(this.saveTile);
    } else this.saveTile?.remove();
    this.at.tiles = Math.max(0, Math.min(this.at.tiles, this.track.children.length - 1));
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
    return { words: this.words, ask: this.line, tabs: this.tabs, tiles: this.track }[zone];
  },

  mark() {
    this.node.querySelectorAll(".fy-focus").forEach((node) => node.classList.remove("fy-focus"));
    const row = this.row();
    const node = this.zone === "ask" ? this.ask : row?.children[this.at[this.zone]];
    if (node) node.classList.add("fy-focus");
    if (this.zone === "tabs" && node) {
      // The row of moods moves only as far as the chosen one needs.
      const right = node.offsetLeft + node.offsetWidth;
      const room = this.node.offsetWidth * 0.95;
      this.tabs.style.transform = `translate3d(${-Math.max(0, right - room)}px,0,0)`;
    }
    const most = Math.max(0, this.track.children.length - TILES_ACROSS);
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
    const order = ["words", ...(this.page?.ask ? ["ask"] : []), "tabs", "tiles"];
    if (direction === "up" || direction === "down") {
      if (held) return;
      const next = order.indexOf(this.zone) + (direction === "down" ? 1 : -1);
      if (next < 0) this.go("menu");
      else if (order[next]) this.go(order[next]);
      return;
    }
    if (this.zone === "ask") return;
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
    if (kind === "everyone") return this.chooseWho();
    if (kind === "ask") return void Router.navigate("scout", { page: "ask" });
    if (kind === "page") return void Router.navigate("scout", { page: key });
    if (kind === "pick") {
      const pick = this.page.picks.find((one) => one.key === key);
      return openTitle({ ...pick, catalogType: pick.type });
    }
    if (["you", "mood", "quick"].includes(kind)) this.core?.forYouFocus(kind, key);
    else this.core?.forYouPress(kind, key);
  },

  openBox(box) {
    this.closeBox();
    this.box = box;
    this.node.append(box.node);
  },

  closeBox() {
    this.box?.close();
    this.box = null;
    this.people = null;
  },

  chooseLength() {
    const { lengths, lengthTitle } = this.page;
    this.openBox(
      new ChoiceBox({
        title: lengthTitle,
        choices: lengths,
        at: Math.max(0, lengths.findIndex((one) => one.on)),
        onChoose: ({ key }) => {
          this.closeBox();
          this.core?.forYouPress("length", key);
        }
      })
    );
  },

  everyone() {
    return this.page.everyone.map((one) => ({ ...one, label: `${one.on ? "✓" : "\u2003"} ${one.label}` }));
  },

  /** Who watches: the box stays open, as more than one can join. */
  chooseWho() {
    const people = new ChoiceBox({ title: this.page.whoTitle, sub: this.page.whoHint, choices: this.everyone(), onChoose: (one) => this.joinOrLeave(one) });
    this.openBox(people);
    this.people = people;
  },

  joinOrLeave({ kind, key, on, label }) {
    if (kind === "you") return;
    if (kind === "family" || on) return this.core?.forYouPress(kind, key);
    const join = (pin) =>
      this.core.forYouJoin(Number(key), pin, WatchedItemsStore.listForProfile(key).map(watchedOf), WatchProgressStore.listForProfile(key).map(progressOf));
    if (!ProfileGuard.hasPin(key)) return void join(null);
    const done = () => (this.asking = null);
    this.asking = askPin({
      profileId: key,
      heading: label.trim(),
      support: I18n.t("profile_pin_enter", {}),
      check: join,
      onOpen: done,
      onLeave: done,
      onForgot: () => {
        done();
        void Router.navigate("phoneSetup", { forgottenPinOf: key });
      }
    });
  },

  /** The menu a title has on the other pages, with "More like this". */
  openOptions(pick) {
    const options = new PosterOptionsDialogController({
      extra: [{ action: "moreLike", label: this.page.more, run: () => this.core?.forYouPress("like", pick.key) }],
      onDetails: () => {
        options.destroy({ restoreFocus: false });
        void openTitle({ ...pick, catalogType: pick.type });
      },
      onDismiss: () => (this.options = null)
    });
    this.options = options;
    void options.open(pick);
  },

  onKeyDown(event) {
    const direction = DIRECTIONS[event.keyCode];
    if (!direction && event.keyCode !== 13) return;
    event.preventDefault?.();
    if (this.box) return this.box.onKeyDown(event);
    if (direction) return this.step(direction, Boolean(event.repeat));
    if (event.repeat) return;
    if (this.zone === "menu") {
      if (!openMenuPage(this.menu.focused, "forYou")) this.go("tabs");
      return;
    }
    if (this.zone === "ask") return this.press(this.ask);
    const node = this.row().children[this.at[this.zone]];
    if (!node) return;
    if (node.dataset.kind !== "pick") return this.press(node);
    // A title opens when OK is let go; held, it opens its menu.
    const pick = this.page.picks.find((one) => one.key === node.dataset.key);
    clearTimeout(this.holding);
    this.pressed = node;
    this.holding = setTimeout(() => {
      this.pressed = null;
      if (this.open) this.openOptions(pick);
    }, HOLD_MS);
  },

  onKeyUp(event) {
    if (event.keyCode !== 13 || !this.pressed) return;
    const node = this.pressed;
    this.pressed = null;
    clearTimeout(this.holding);
    this.press(node);
  },

  onPointerSurfaceActivate(target) {
    if (this.box) return this.box.onPointer(target), true;
    const word = target?.closest?.(".cp-menu-item");
    if (word) return openMenuPage(word.dataset.route, "forYou");
    const node = target?.closest?.("[data-kind]");
    if (!node || !this.page) return false;
    const zone = ["words", "ask", "tabs", "tiles"].find((one) => this.row(one).contains(node));
    if (!zone) return false;
    if (zone !== "ask") this.at[zone] = [...this.row(zone).children].indexOf(node);
    this.go(zone);
    this.press(node);
    return true;
  },

  consumeBackRequest() {
    if (this.box) this.closeBox();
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
    clearTimeout(this.holding);
    this.pressed = null;
    this.closeBox();
    this.asking?.();
    this.asking = null;
    this.options?.destroy({ restoreFocus: false });
    this.options = null;
    this.stopTelling?.();
    this.stopTelling = null;
    this.menu?.stop();
    park(this.container);
  }
};
