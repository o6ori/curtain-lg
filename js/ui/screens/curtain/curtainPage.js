/**
 * Home, Shows and Movies: the top menu over rows of titles. A page keeps its rows and its place between visits.
 * servicePage.js is the same page with other rows and a name in place of the menu.
 */
import { I18n } from "../../../i18n/index.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { PosterWall } from "../../../core/profile/posterWall.js";
import { PosterOptionsDialogController } from "../../components/posterOptionsMenu.js";
import { HomePicture } from "./homePicture.js";
import { KidsNote } from "./kidsNote.js";
import { CurtainRows } from "./curtainRows.js";
import { RowStage } from "./rowStage.js";
import { learnFacts } from "./titleFacts.js";
import { backFromMenu, openMenuPage, leaveTitle, openTitle, prepareTitle } from "./openPages.js";
import { whenCalm } from "../../../runtime/whenCalm.js";
import { park, unpark } from "../../navigation/parked.js";
import { TopMenu } from "./topMenu.js";

const HOLD_MS = 650;
/** How long the remote rests on a title before its page is fetched, and how long before those beside it are. */
const AHEAD_MS = 250;
const AROUND_MS = 1500;
const DIRECTIONS = { 37: "left", 38: "up", 39: "right", 40: "down" };

export function createCurtainPage(page, { source = CurtainRows, makeMenu = () => new TopMenu(page), stays = true } = {}) {
  return {
    container: null,

    mount() {
      this.container = document.getElementById(page);
      this.container.style.display = "block";
      if (!this.node) this.build();
      if (this.node.parentNode !== this.container) this.container.append(this.node);
      unpark(this.container);
      this.open = true;
      this.stirred = false;
      this.menu.start();
      const stops = [source.watch(() => this.showRows()), KidsNote.watch(() => this.showRows())];
      this.stopWatching = () => stops.forEach((stop) => stop());
      if (page === "home") void CurtainRows.refreshContinueWatching();
      this.showRows();
      this.toRows();
    },

    build() {
      this.node = document.createElement("div");
      this.node.className = "cp-page";
      this.note = document.createElement("div");
      this.note.className = "cp-note";
      this.stage = new RowStage({
        onRest: (item, row) => this.rested(item, row),
        onNeed: (keys) => source.need(keys),
        onMore: (key) => source.more(key)
      });
      this.menu = makeMenu();
      this.node.append(this.stage.node, this.note, this.menu.node);
      if (page === "home") CurtainRows.onSaved = (rows, changed) => HomePicture.keep(rows, this.menu.node, changed);
    },

    /** Built beside the screen before anyone goes there, and kept as it would look now. */
    prepare() {
      if (this.stopKeeping) return;
      let asked = false;
      const bring = () => {
        asked = false;
        if (this.open) return;
        const rows = this.rowsNow();
        if (!rows?.slice(0, 2).some((row) => row.items.length)) return source.need((rows || []).slice(0, 2).map((row) => row.key));
        if (!this.node) {
          this.container = document.getElementById(page);
          park(this.container);
          this.build();
          this.container.append(this.node);
        }
        this.stage.setRows(rows);
      };
      const soon = () => {
        if (asked || this.open) return;
        asked = true;
        whenCalm(bring);
      };
      this.stopKeeping = source.watch(soon);
      bring();
      if (page === "home") void CurtainRows.refreshContinueWatching();
    },

    /** Another profile's titles are gone before its own are known. */
    rowsNow() {
      const profile = ProfileManager.getActiveProfileId();
      if (this.stage && this.profile !== profile) this.stage.setRows([]);
      this.profile = profile;
      return source.page(page);
    },

    showRows() {
      if (!this.open) return;
      const rows = this.rowsNow();
      const loaded = rows?.some((row) => row.items.length);
      this.isInitialHomeLoading = page === "home" && (!loaded || HomePicture.standing());
      if (!rows) return;
      this.stage.setRows(rows);
      if (page === "home") PosterWall.remember(rows);
      const kids = KidsNote.text();
      this.note.textContent = rows.length
        ? ""
        : kids
          ? kids.join("\n")
          : I18n.t("curtain_no_rows", {}, { fallback: "There is nothing to show here yet. Add an add-on in Settings to fill this page." });
      // The page starts in its rows, also when they come later than the first press could.
      if (!rows.length) this.toMenu();
      else if (!this.stirred && this.menu.focused) this.toRows();
      if (loaded && page === "home" && HomePicture.standing()) return this.takeOver();
      const guard = globalThis.NuvioBootGuard;
      if ((!rows.length || !this.isInitialHomeLoading) && guard?.isSplashVisible?.() && !guard.isActive()) guard.ready();
    },

    /** From the picture of last time to this page, with what was pressed on it. */
    takeOver() {
      if (this.takingOver) return;
      this.takingOver = true;
      HomePicture.handOver(this.stage, (keys) => {
        this.isInitialHomeLoading = false;
        globalThis.NuvioBootGuard.ready();
        if (!this.open) return;
        keys.forEach((keyCode) => {
          this.onKeyDown({ keyCode });
          this.onKeyUp({ keyCode });
        });
      });
    },

    rested(item) {
      if (!this.open) return void learnFacts(item).then((more) => more && this.stage.update(item));
      this.playTrailer();
      const near = [item, ...this.stage.neighbours()];
      near.forEach((one) => {
        void learnFacts(one).then((more) => {
          if (more && this.open) this.stage.update(one);
        });
      });
      this.lookAhead(near);
    },

    lookAhead([item, ...around]) {
      clearTimeout(this.ahead);
      this.ahead = setTimeout(() => {
        void prepareTitle(item, true);
        this.ahead = setTimeout(() => around.slice(0, 2).forEach((one) => void prepareTitle(one)), AROUND_MS);
      }, AHEAD_MS);
    },

    /** A trailer plays only while the page is in its rows and nothing lies over it. */
    playTrailer() {
      const { trailer } = this.stage.frame;
      if (this.open && !this.options && !this.menu.focused && this.stage.item) trailer.rest(this.stage.item);
      else trailer.stop();
    },

    toRows() {
      if (!this.stage.row) return this.toMenu();
      this.menu.blur();
      this.node.classList.add("in-rows");
      this.playTrailer();
    },

    toMenu() {
      this.stage.frame.trailer.stop();
      this.node.classList.remove("in-rows");
      if (!this.menu.focused) this.menu.focus();
    },

    onKeyDown(event) {
      this.stirred = true;
      clearTimeout(this.ahead);
      const direction = DIRECTIONS[event.keyCode];
      const held = Boolean(event.repeat);
      if (direction) {
        event.preventDefault?.();
        leaveTitle();
        clearTimeout(this.holding);
        this.pressed = null;
        if (this.menu.focused) {
          if (direction === "down" && !held) this.toRows();
          else if (direction !== "down" && direction !== "up") this.menu.step(direction === "right" ? 1 : -1);
        } else if (!this.stage.press(direction, held) && direction === "up" && !held) {
          this.toMenu();
        }
        return;
      }
      if (event.keyCode !== 13) return;
      event.preventDefault?.();
      if (held || this.pressed) return;
      const item = this.menu.focused ? null : this.stage.item;
      this.pressed = { route: this.menu.focused, item };
      if (item && item.type !== "folder") this.holding = setTimeout(() => this.openOptions(item), HOLD_MS);
    },

    onKeyUp(event) {
      if (event.keyCode !== 13 || !this.pressed) return;
      const { route, item } = this.pressed;
      this.pressed = null;
      clearTimeout(this.holding);
      if (route) this.choose(route);
      else if (item) openTitle(item);
    },

    choose(route) {
      if (!openMenuPage(route, page)) this.onSidebarReselect();
    },

    openOptions(item) {
      this.pressed = null;
      const options = new PosterOptionsDialogController({
        onDetails: () => {
          options.destroy({ restoreFocus: false });
          void openTitle(item.entry ? { ...item, entry: null } : item);
        },
        onDismiss: () => {
          this.options = null;
          this.playTrailer();
        },
        onChanged: () => {
          if (page === "home") void CurtainRows.refreshContinueWatching();
        }
      });
      this.options = options;
      this.playTrailer();
      void options.open(item);
    },

    /** The remote's pointer. */
    onPointerSurfaceActivate(target) {
      const word = target?.closest?.(".cp-menu-item");
      if (word) return this.choose(word.dataset.route), true;
      if (target?.closest?.(".cp-frame") && this.stage.item) return void openTitle(this.stage.item), true;
      const card = target?.closest?.(".cp-card");
      if (!card || !this.stage.chooseNode(card)) return false;
      this.toRows();
      return true;
    },

    onSidebarReselect() {
      this.toRows();
    },

    consumeBackRequest() {
      this.stirred = true;
      if (this.menu.focused) backFromMenu(page);
      else this.toMenu();
      return true;
    },

    cleanup() {
      this.open = false;
      clearTimeout(this.ahead);
      clearTimeout(this.holding);
      this.pressed = null;
      this.options?.destroy({ restoreFocus: false });
      this.options = null;
      this.stopWatching?.();
      this.stage?.frame.trailer.stop();
      this.menu?.stop();
      if (!this.container) return;
      if (stays) return park(this.container);
      this.node?.remove();
      this.container.style.display = "none";
    }
  };
}
