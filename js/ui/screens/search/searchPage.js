/**
 * Search: letters at the left, posters at the right. With nothing typed the posters are what Home has, mixed. The
 * asking of the add-ons is the base app's own (searchRows).
 */
import { customPosterForItem } from "../../../core/poster/customPoster.js";
import { SearchHistoryStore } from "../../../data/local/searchHistoryStore.js";
import { LayoutPreferences } from "../../../data/local/layoutPreferences.js";
import { I18n } from "../../../i18n/index.js";
import { openPhoneDialog } from "../../components/phoneDialog.js";
import { PosterOptionsDialogController } from "../../components/posterOptionsMenu.js";
import { isTitleItemWatched } from "../../components/watchedTitleBadge.js";
import { iconMarkup, ROOT_SIDEBAR_ITEMS } from "../../components/sidebarNavigation.js";
import { CurtainRows } from "../curtain/curtainRows.js";
import { KidsNote } from "../curtain/kidsNote.js";
import { backFromMenu, openMenuPage, openTitle } from "../curtain/openPages.js";
import { itemOf } from "../curtain/titleItems.js";
import { drawn, park, unpark } from "../../navigation/parked.js";
import { TopMenu } from "../curtain/topMenu.js";
import { PosterGrid } from "./posterGrid.js";
import { COLUMNS, KEYS, START_KEY, stepOnKeys, typed } from "./searchKeys.js";
import { buildSearchPage } from "./searchPhonePage.js";
import { SearchScreen } from "./searchScreen.js";
import { bestFirst, mixed } from "./titleOrder.js";

const HOLD_MS = 650;
const TYPING_MS = 350;
const SHORTEST = 2;
const LONGEST = 80;
const HOME_ROWS = 14;
const MOST_TITLES = 240;
const RECENT = 3;
const DIRECTIONS = { 37: "left", 38: "up", 39: "right", 40: "down" };
const LENS = ROOT_SIDEBAR_ITEMS.find((item) => item.route === "search");
const FIRST_KEY = { key: START_KEY, column: 0 };

const t = (key) => I18n.t(key);
const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

/** The mark says IMDb, so only what an add-on gave as the title's score there counts. */
const score = (item) => {
  const number = /^https?:/.test(item.addonBaseUrl) ? Number.parseFloat(item.imdbRating) : 0;
  return number > 0 ? number.toFixed(1) : "";
};

export const SearchPage = {
  container: null,

  mount({ query = "" } = {}, { isBackNavigation } = {}) {
    this.container = document.getElementById("search");
    this.container.style.display = "block";
    const standing = this.standing;
    this.standing = false;
    if (!this.node) this.build();
    if (this.node.parentNode !== this.container) this.container.append(this.node);
    unpark(this.container);
    this.open = true;
    this.layoutPrefs = LayoutPreferences.get();
    this.menu.start();
    const stops = [CurtainRows.watch(() => this.showExplore()), KidsNote.watch(() => this.showNote())];
    const keyboard = ({ detail }) => detail && detail.visibility === false && this.input.blur();
    document.addEventListener("keyboardStateChange", keyboard);
    this.stopWatching = () => {
      stops.forEach((stop) => stop());
      document.removeEventListener("keyboardStateChange", keyboard);
    };
    if (!standing) this.showRecent();
    if (isBackNavigation && this.visited) this.setZone(this.zone);
    else {
      this.visited = true;
      this.place = FIRST_KEY;
      if (!standing) this.startOver(query);
      else if (String(query).trim()) this.write(String(query).trim(), 0);
      this.setZone("keys");
    }
    // A page that stood ready is seen first.
    void (standing ? drawn() : Promise.resolve()).then(() => {
      if (!this.open) return;
      this.showExplore();
      void this.learnWatched();
    });
  },

  startOver(query = "") {
    this.grid.at = 0;
    this.text = null;
    this.write(String(query).trim(), 0);
  },

  /** Has the page stand beside the screen as it opens from the menu. */
  prepare() {
    if (this.open || this.standing) return;
    this.container = document.getElementById("search");
    park(this.container);
    if (!this.node) this.build();
    if (this.node.parentNode !== this.container) this.container.append(this.node);
    this.standing = true;
    this.place = FIRST_KEY;
    this.showRecent();
    this.startOver();
    this.setZone("keys");
  },

  build() {
    this.node = make("cp-page sr-page");
    this.words = make("sr-words");
    this.wordsText = make("sr-words-text");
    this.input = document.createElement("input");
    this.input.className = "sr-input";
    this.input.type = "text";
    this.input.autocomplete = "off";
    this.input.maxLength = LONGEST;
    this.input.tabIndex = -1;
    this.input.setAttribute("aria-label", t("nav_search"));
    this.input.addEventListener("input", () => this.write(this.input.value));
    this.input.addEventListener("blur", () => this.node.classList.remove("sr-typing"));
    this.words.append(this.wordsText, this.input);
    this.phone = make("sr-phone");
    this.phone.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 1h10a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zm0 4v13h10V5H7zm5 14.5a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>';
    this.phone.setAttribute("aria-label", t("search_from_phone"));
    this.keys = make("sr-keys");
    this.keyNodes = KEYS.map(({ key, row, column, width, shift }) => {
      const node = make(`sr-key${width > 1 ? " sr-wide" : ""}`, { space: t("search_keys_space"), delete: t("search_keys_delete") }[key] || key);
      node.style.transform = `translate(calc(${(column + shift) * 70.4} * var(--cp)),calc(${row * 114} * var(--cp)))`;
      node.style.width = `calc(${width * 70.4 - 11} * var(--cp))`;
      this.keys.append(node);
      return node;
    });
    this.recent = make("sr-recent");
    this.title = make("sr-title");
    this.note = make("sr-note");
    this.watchedTitleIds = new Set();
    this.grid = new PosterGrid({ score, watched: (item) => isTitleItemWatched(item, this.watchedTitleIds) });
    this.menu = new TopMenu("search");
    this.node.append(this.words, this.phone, this.keys, this.recent, this.title, this.note, this.grid.node, this.menu.node);
    this.zone = "keys";
    this.place = FIRST_KEY;
    this.recentAt = 0;
    this.found = [];
    this.loadToken = 0;
  },

  get searching() {
    return this.text.trim().length >= SHORTEST;
  },

  // What is typed and what is shown for it

  /** The typed words are now [text]. Asks the add-ons once nothing was typed for a moment. */
  write(text, wait = TYPING_MS) {
    const next = text.replace(/^\s+/, "").slice(0, LONGEST);
    if (next === this.text) return;
    const before = this.text == null ? null : this.text.trim();
    this.text = next;
    this.wordsText.textContent = next || t("nav_search");
    this.words.classList.toggle("empty", !next);
    // Of long words the end shows, where the next letter goes.
    this.wordsText.scrollLeft = this.wordsText.scrollWidth;
    if (this.input.value !== next && document.activeElement !== this.input) this.input.value = next;
    if (next.trim() === before) return;
    clearTimeout(this.typing);
    this.loadToken += 1;
    SearchScreen.cancelActiveSearchRequests.call(this);
    this.pending = this.searching;
    if (this.searching) {
      this.showNote();
      this.typing = setTimeout(() => void this.search(this.text.trim()), wait);
    } else {
      this.found = [];
      this.grid.at = 0;
      this.showExplore();
    }
  },

  async search(query) {
    const token = this.loadToken;
    const show = (rows) => {
      if (token !== this.loadToken) return;
      this.foundFor = query;
      this.found = bestFirst(rows.map((row) => (row.initialItems || row.items).map((item) => itemOf(item, row))), query);
      if (!this.grid.focused) this.grid.at = 0;
      this.showTitles(this.found);
    };
    const rows = await SearchScreen.searchRows.call(this, query, { token, onRowsPublished: show }).catch(() => []);
    if (token !== this.loadToken) return;
    this.pending = false;
    show(rows);
    void this.learnWatched();
  },

  /** What Home has, while nothing is searched for. Titles that come later go to the end once the remote is among them. */
  showExplore() {
    if (!(this.open || this.standing) || this.searching) return;
    const rows = (CurtainRows.page("home") || []).filter(({ key }) => key !== "continue_watching");
    CurtainRows.need(rows.slice(0, HOME_ROWS).map((row) => row.key));
    const titles = rows.map((row) => row.items.filter((item) => item.type !== "folder"));
    this.showTitles(mixed(this.grid.focused ? [this.grid.items, ...titles] : titles).slice(0, MOST_TITLES), this.grid.focused);
  },

  showTitles(items, further = false) {
    const layout = LayoutPreferences.get();
    const shown = items.map((item) => customPosterForItem(item, "search", "poster", layout));
    this.grid.set(further ? [...this.grid.items, ...shown.filter((item) => !this.grid.items.some((one) => one.id === item.id && one.type === item.type))] : shown);
    if (this.zone === "posters" && !shown.length) this.setZone("keys");
    this.showNote();
  },

  showNote() {
    if (!this.open && !this.standing) return;
    this.title.textContent = this.searching ? `“${this.text.trim()}”` : t("search_explore_title");
    const none = this.searching && !this.pending && !this.found.length;
    this.node.classList.toggle("sr-waiting", Boolean(this.searching && this.pending));
    const words = KidsNote.text() || [t("search_no_results_title"), t("search_no_results_subtitle")];
    this.note.textContent = none ? words.join("\n") : "";
  },

  showRecent() {
    const list = SearchHistoryStore.list().slice(0, RECENT);
    this.recentList = list.length ? [...list.map((query) => ({ query })), { clear: true }] : [];
    this.recent.textContent = "";
    this.recentNodes = this.recentList.map(({ query, clear }) => {
      const node = make(`sr-recent-line${clear ? " clear" : ""}`);
      if (query) node.innerHTML = iconMarkup(LENS, "sr-recent-icon");
      node.append(make("sr-recent-words", query || t("search_recent_clear")));
      this.recent.append(node);
      return node;
    });
    this.recentAt = Math.min(this.recentAt, Math.max(0, this.recentList.length - 1));
    if (this.zone === "recent" && !this.recentList.length) this.setZone("keys");
  },

  async learnWatched() {
    await SearchScreen.refreshWatchedTitleIds.call(this, this.grid.items).catch(() => null);
    if (this.open) this.grid.mark();
  },

  remember() {
    if (!this.searching) return;
    SearchHistoryStore.save(this.text.trim());
    this.showRecent();
  },

  // Where the remote is

  /** "words", "phone", "keys", "recent" or "posters"; the menu keeps its own place. */
  setZone(zone) {
    this.zone = zone;
    this.menu.blur();
    this.draw();
  },

  draw() {
    const here = (zone) => this.zone === zone && !this.menu.focused;
    this.words.classList.toggle("sr-focus", here("words"));
    this.phone.classList.toggle("sr-focus", here("phone"));
    this.keyNodes.forEach((node, at) => node.classList.toggle("sr-focus", here("keys") && at === this.place.key));
    this.recentNodes.forEach((node, at) => node.classList.toggle("sr-focus", here("recent") && at === this.recentAt));
    this.grid.focus(here("posters"));
  },

  toMenu() {
    this.menu.focus();
    this.draw();
  },

  toPosters() {
    if (!this.grid.items.length) return;
    this.cameFrom = this.zone;
    this.setZone("posters");
  },

  move(direction, held) {
    const { zone } = this;
    if (zone === "posters") {
      const left = this.grid.press(direction);
      if (left === "left") this.setZone(this.cameFrom || "keys");
      else if (left === "up" && !held) this.toMenu();
    } else if (zone === "keys") {
      const next = stepOnKeys(this.place, direction);
      if (typeof next === "object") {
        this.place = next;
        this.draw();
      } else if (next === "right") this.toPosters();
      else if (next === "up") this.setZone(this.place.column === COLUMNS - 1 ? "phone" : "words");
      else if (next === "down" && this.recentList.length) {
        this.recentAt = 0;
        this.setZone("recent");
      }
    } else if (zone === "recent") {
      const next = this.recentAt + { up: -1, down: 1, left: 0, right: 0 }[direction];
      if (direction === "right") this.toPosters();
      else if (next < 0) this.setZone("keys");
      else if (next < this.recentList.length) {
        this.recentAt = next;
        this.draw();
      }
    } else if (direction === "down") this.setZone("keys");
    else if (direction === "up" && !held) this.toMenu();
    else if (direction === "left") this.setZone("words");
    else if (direction === "right") zone === "words" ? this.setZone("phone") : this.toPosters();
  },

  // Keys of the remote, a keyboard and the pointer

  onKeyDown(event) {
    const direction = DIRECTIONS[event.keyCode];
    const held = Boolean(event.repeat);
    if (document.activeElement === this.input) return this.whileTyping(event, direction);
    if (direction) {
      event.preventDefault?.();
      this.release();
      if (!this.menu.focused) return this.move(direction, held);
      if (direction === "down" && !held) this.setZone(this.zone);
      else if (direction === "left" || direction === "right") this.menu.step(direction === "right" ? 1 : -1);
      return;
    }
    if (event.keyCode === 13) {
      event.preventDefault?.();
      if (!held && !this.pressed) this.pressDown();
      return;
    }
    const sign = String(event.key || "");
    if ([...sign].length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault?.();
      this.write(sign === " " ? typed(this.text, "space") : this.text + sign);
    }
  },

  /** The TV's own keyboard is up. */
  whileTyping(event, direction) {
    if (event.keyCode !== 13 && direction !== "down" && direction !== "up") return;
    event.preventDefault?.();
    this.pressed = null;
    this.input.blur();
    if (event.keyCode === 13) this.remember();
    if (direction === "down") this.setZone("keys");
  },

  pressDown() {
    const zone = this.menu.focused ? "menu" : this.zone;
    this.pressed = { zone, item: this.grid.item };
    if (zone === "keys") {
      const { key } = KEYS[this.place.key];
      this.write(typed(this.text, key));
      if (key === "delete") this.holding = setTimeout(() => this.write(""), HOLD_MS);
    } else if (zone === "posters") this.holding = setTimeout(() => this.openOptions(this.pressed.item), HOLD_MS);
  },

  release() {
    clearTimeout(this.holding);
    this.pressed = null;
  },

  onKeyUp(event) {
    if (event.keyCode !== 13 || !this.pressed) return;
    const { zone, item } = this.pressed;
    const route = this.menu.focused;
    this.release();
    if (zone === "menu") {
      if (route && !openMenuPage(route, "search")) this.setZone(this.zone);
    } else this.act(zone, item);
  },

  act(zone, item) {
    if (zone === "posters" && item) {
      this.remember();
      void openTitle(item);
    } else if (zone === "words") this.openKeyboard();
    else if (zone === "phone") this.askPhone();
    else if (zone === "recent") {
      const line = this.recentList[this.recentAt];
      if (line.clear) {
        SearchHistoryStore.clear();
        this.showRecent();
      } else this.write(line.query, 0);
    }
  },

  openKeyboard() {
    this.input.value = this.text;
    this.node.classList.add("sr-typing");
    this.input.focus();
    this.input.setSelectionRange?.(this.text.length, this.text.length);
  },

  /** Words from the phone that is a remote. */
  searchFor(words) {
    this.closePhone?.();
    this.input.blur();
    this.write(words, 0);
    this.remember();
  },

  /** What is found for the words, for a phone to pick from. */
  titles() {
    return this.open && this.searching && this.foundFor === this.text.trim() ? this.found : [];
  },

  askPhone() {
    this.closePhone = openPhoneDialog({
      title: t("search_from_phone"),
      step: t("search_phone_step"),
      html: buildSearchPage({ t, locale: I18n.getLocale?.(), text: this.text }),
      onClose: () => (this.closePhone = null),
      handle: async ({ method, path, body }) => {
        if (method !== "POST" || path !== "/api/text" || typeof body?.text !== "string") return { status: 404, json: {} };
        this.write(body.text);
        if (body.done) {
          this.remember();
          // The phone gets its answer before the page behind it goes away.
          setTimeout(() => this.closePhone?.(), 1200);
        }
        return { json: {} };
      }
    });
  },

  openOptions(item) {
    this.pressed = null;
    this.options = new PosterOptionsDialogController({
      onDetails: () => {
        this.options.destroy({ restoreFocus: false });
        void openTitle(item);
      },
      onDismiss: () => (this.options = null),
      onChanged: () => void this.learnWatched()
    });
    void this.options.open(item);
  },

  onPointerSurfaceActivate(target) {
    const near = (selector) => target?.closest?.(selector);
    const word = near(".cp-menu-item");
    if (word) return openMenuPage(word.dataset.route, "search");
    const key = this.keyNodes.indexOf(near(".sr-key"));
    const line = this.recentNodes.indexOf(near(".sr-recent-line"));
    if (key >= 0) {
      this.place = { key, column: KEYS[key].column };
      this.setZone("keys");
      this.write(typed(this.text, KEYS[key].key));
    } else if (line >= 0) {
      this.recentAt = line;
      this.setZone("recent");
      this.act("recent");
    } else if (near(".sr-words") || near(".sr-phone")) {
      this.setZone(near(".sr-words") ? "words" : "phone");
      this.act(this.zone);
    } else if (near(".sr-card") && this.grid.chooseNode(near(".sr-card"))) {
      this.toPosters();
      this.act("posters", this.grid.item);
    } else return false;
    return true;
  },

  onSidebarReselect() {
    this.setZone("keys");
  },

  consumeBackRequest() {
    if (document.activeElement === this.input) this.input.blur();
    else if (this.menu.focused) backFromMenu("search");
    else if (this.zone === "posters") this.setZone("keys");
    else return false;
    return true;
  },

  cleanup() {
    this.open = false;
    clearTimeout(this.typing);
    this.release();
    this.loadToken += 1;
    SearchScreen.cancelActiveSearchRequests.call(this);
    this.input?.blur();
    this.closePhone?.();
    this.options?.destroy({ restoreFocus: false });
    this.options = null;
    this.stopWatching?.();
    this.menu?.stop();
    park(this.container);
  }
};
