/** My List: everything the viewer added, the newest first, six posters across. */
import { customPosterForItem } from "../../../core/poster/customPoster.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { LayoutPreferences } from "../../../data/local/layoutPreferences.js";
import { WatchedItemsStore } from "../../../data/local/watchedItemsStore.js";
import { I18n } from "../../../i18n/index.js";
import { whenCalm } from "../../../runtime/whenCalm.js";
import { buildWatchedTitleIdSet, isTitleItemWatched } from "../../components/watchedTitleBadge.js";
import { PosterOptionsDialogController } from "../../components/posterOptionsMenu.js";
import { park, unpark } from "../../navigation/parked.js";
import { PosterGrid } from "../search/posterGrid.js";
import { MyList } from "./myList.js";
import { backFromMenu, leaveTitle, openMenuPage, openTitle, prepareTitle } from "./openPages.js";
import { PosterLook } from "./posterLook.js";
import { isSeries } from "./titleWords.js";
import { TopMenu } from "./topMenu.js";

const ROUTE = "myList";
const HOLD_MS = 650;
const AHEAD_MS = 250;
const ACROSS = 6;
const DIRECTIONS = { 37: "left", 38: "up", 39: "right", 40: "down" };
const FILTERS = [
  { name: "all", label: ["library_type_all", "All"], fits: () => true },
  { name: "movies", label: ["nav_movies", "Movies"], fits: (item) => !isSeries(item.type) },
  { name: "shows", label: ["nav_shows", "Shows"], fits: (item) => isSeries(item.type) }
];

const t = (key, fallback) => I18n.t(key, {}, { fallback });
const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

export const MyListPage = {
  container: null,

  mount(params, { isBackNavigation } = {}) {
    this.stand();
    unpark(this.container);
    this.open = true;
    this.menu.start();
    if (!isBackNavigation) this.startOver();
    this.draw();
    this.read();
  },

  /** Has the page stand beside the screen as it opens from the menu. */
  prepare() {
    if (this.open || this.node) return;
    this.container = document.getElementById(ROUTE);
    park(this.container);
    this.stand();
    this.startOver();
    this.draw();
    this.read();
  },

  stand() {
    this.container = document.getElementById(ROUTE);
    this.container.style.display = "block";
    if (!this.node) this.build();
    if (this.node.parentNode !== this.container) this.container.append(this.node);
  },

  build() {
    this.node = make("cp-page ml-page");
    this.filterRow = make("ml-filters");
    this.filterNodes = FILTERS.map(({ name, label }) => {
      const node = make("fy-tab", t(...label));
      node.dataset.filter = name;
      this.filterRow.append(node);
      return node;
    });
    this.note = make("cp-note");
    this.seen = new Set();
    this.grid = new PosterGrid({ across: ACROSS, score: () => "", watched: (item) => isTitleItemWatched(item, this.seen) });
    this.menu = new TopMenu(ROUTE);
    this.node.append(make("sr-title", t("nav_my_list", "My List")), this.filterRow, this.note, this.grid.node, this.menu.node);
    this.items = null;
    this.startOver();
    let asked = false;
    MyList.watch(() => {
      if (asked) return;
      asked = true;
      whenCalm(() => {
        asked = false;
        this.read();
      });
    });
  },

  startOver() {
    this.filter = FILTERS[0];
    this.grid.at = 0;
    this.zone = "posters";
    if (this.items) this.show();
  },

  /** Reads the list again. What stands there stays until the answer is in. */
  read() {
    const profile = ProfileManager.getActiveProfileId();
    if (this.profile !== profile) {
      this.profile = profile;
      this.items = null;
      this.startOver();
      this.show();
    }
    const turn = (this.turn = (this.turn || 0) + 1);
    const wanted = () => turn === this.turn && profile === ProfileManager.getActiveProfileId();
    MyList.read((items) => {
      this.seen = buildWatchedTitleIdSet(WatchedItemsStore.listForProfile(profile));
      this.items = items;
      this.show();
    }, wanted).catch((error) => {
      console.warn("My List could not be read", error?.stack || error);
      if (!wanted()) return;
      this.items = this.items || [];
      this.show();
    });
  },

  /** Filters are there when the list has both kinds. */
  get filtered() {
    const shows = (this.items || []).filter((item) => isSeries(item.type)).length;
    return shows > 0 && shows < this.items.length;
  },

  show() {
    PosterLook.now();
    const layout = LayoutPreferences.get();
    if (!this.filtered) {
      this.filter = FILTERS[0];
      if (this.zone === "filters") this.zone = "posters";
    }
    const items = (this.items || []).filter(this.filter.fits).map((item) => customPosterForItem(item, "library", "poster", layout));
    this.grid.set(items);
    this.note.textContent = this.items && !items.length ? t("my_list_empty", "Nothing in My List yet.\nOpen a film or a show and choose Add to My List, and it will be here.") : "";
    if (this.open && !items.length && !this.menu.focused) this.menu.focus();
    this.draw();
  },

  draw() {
    const here = !this.menu.focused;
    this.filterRow.classList.toggle("absent", !this.filtered);
    this.filterNodes.forEach((node, at) => {
      node.classList.toggle("on", FILTERS[at] === this.filter);
      node.classList.toggle("fy-focus", here && this.zone === "filters" && FILTERS[at] === this.filter);
    });
    this.grid.focus(here && this.zone === "posters");
    this.lookAhead();
  },

  /** The page of the title the remote rests on is built before it is opened. */
  lookAhead() {
    clearTimeout(this.ahead);
    if (!this.open || !this.grid.focused || !this.grid.item) return;
    this.ahead = setTimeout(() => void prepareTitle(this.grid.item, true), AHEAD_MS);
  },

  setZone(zone) {
    this.zone = zone;
    this.menu.blur();
    this.draw();
  },

  toMenu() {
    this.menu.focus();
    this.draw();
  },

  /** From the menu to where the remote was. */
  toPage() {
    if (this.grid.items.length) this.setZone(this.zone);
  },

  move(direction, held) {
    if (this.zone === "filters") {
      const next = FILTERS[FILTERS.indexOf(this.filter) + { left: -1, right: 1 }[direction]];
      if (direction === "down") this.setZone("posters");
      else if (direction === "up" && !held) this.toMenu();
      else if (next) {
        this.filter = next;
        this.grid.at = 0;
        this.show();
      }
      return;
    }
    if (this.grid.press(direction) === "up" && !held) return this.filtered ? this.setZone("filters") : this.toMenu();
    this.lookAhead();
  },

  onKeyDown(event) {
    const direction = DIRECTIONS[event.keyCode];
    const held = Boolean(event.repeat);
    if (direction) {
      event.preventDefault?.();
      leaveTitle();
      this.release();
      if (!this.menu.focused) this.move(direction, held);
      else if (direction === "down" && !held) this.toPage();
      else if (direction === "left" || direction === "right") this.menu.step(direction === "right" ? 1 : -1);
      return;
    }
    if (event.keyCode !== 13) return;
    event.preventDefault?.();
    if (held || this.pressed) return;
    const item = !this.menu.focused && this.zone === "posters" ? this.grid.item : null;
    this.pressed = { route: this.menu.focused, item };
    if (item) this.holding = setTimeout(() => this.openOptions(item), HOLD_MS);
  },

  release() {
    clearTimeout(this.holding);
    this.pressed = null;
  },

  onKeyUp(event) {
    if (event.keyCode !== 13 || !this.pressed) return;
    const { route, item } = this.pressed;
    this.release();
    if (route && !openMenuPage(route, ROUTE)) this.toPage();
    else if (item) void openTitle(item);
  },

  openOptions(item) {
    this.pressed = null;
    const options = new PosterOptionsDialogController({
      onDetails: () => {
        options.destroy({ restoreFocus: false });
        void openTitle(item);
      },
      onDismiss: () => (this.options = null),
      onChanged: () => this.read()
    });
    this.options = options;
    void options.open(item);
  },

  /** The remote's pointer. */
  onPointerSurfaceActivate(target) {
    const near = (selector) => target?.closest?.(selector);
    const word = near(".cp-menu-item");
    if (word) {
      if (!openMenuPage(word.dataset.route, ROUTE)) this.toPage();
    } else if (near(".fy-tab")) {
      this.filter = FILTERS.find(({ name }) => name === near(".fy-tab").dataset.filter);
      this.grid.at = 0;
      this.setZone("filters");
      this.show();
    } else if (near(".sr-card") && this.grid.chooseNode(near(".sr-card"))) {
      this.setZone("posters");
      void openTitle(this.grid.item);
    } else return false;
    return true;
  },

  onSidebarReselect() {
    this.toPage();
  },

  consumeBackRequest() {
    if (this.menu.focused) backFromMenu(ROUTE);
    else this.toMenu();
    return true;
  },

  cleanup() {
    this.open = false;
    clearTimeout(this.ahead);
    this.release();
    this.options?.destroy({ restoreFocus: false });
    this.options = null;
    this.menu?.stop();
    park(this.container);
  }
};
