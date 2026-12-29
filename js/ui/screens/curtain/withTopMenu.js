/**
 * Gives a page of the base app Curtain's top menu in place of its bar at the side: Up from the topmost thing reaches the
 * menu, Down leaves it. The page itself stays as it is.
 */
import { backFromMenu, openMenuPage } from "./openPages.js";
import { TopMenu } from "./topMenu.js";

const DIALOGS = ["textDialog", "optionDialog", "openPicker"];

export function withTopMenu(route, screen) {
  return Object.assign(Object.create(screen), {
    async mount(...args) {
      this.haveMenu();
      this.menu.start();
      this.place.append(this.menu.node);
      return screen.mount.apply(this, args);
    },

    /** The menu has a place of its own that stays: putting something in between two pages has the later one styled anew. */
    haveMenu() {
      if (this.menu) return;
      this.menu = new TopMenu(route);
      this.place = document.createElement("div");
      this.place.className = "cp-menu-place";
      const page = document.getElementById(route);
      page.classList.add("cp-under-menu");
      page.parentNode.append(this.place);
    },

    prepare() {
      this.haveMenu();
      return screen.prepare?.call(this);
    },

    cleanup(...args) {
      this.menu?.stop();
      this.menu?.node.remove();
      this.left = null;
      return screen.cleanup?.apply(this, args);
    },

    /** What the page does when it wants its bar at the side: Left at the edge does nothing here, Back opens the menu. */
    async openSidebar() {
      if (!this.goingLeft) this.toMenu();
      return true;
    },

    toMenu() {
      if (this.menu.focused) return;
      this.left = this.container?.querySelector(".focused") || null;
      this.left?.classList.remove("focused");
      this.left?.blur?.();
      this.menu.focus();
    },

    toPage() {
      const node = this.left;
      this.left = null;
      this.menu.blur();
      if (node?.isConnected && !this.container.querySelector(".focused")) {
        node.classList.add("focused");
        node.focus?.({ preventScroll: true });
      } else if (!node?.isConnected) {
        this.focusZone = "content";
        void (this.closeSidebarToNav || this.closeSidebarToContent)?.call(this);
      }
    },

    async onKeyDown(event) {
      const code = Number(event?.keyCode || 0);
      if (this.menu?.focused) {
        if (![13, 37, 38, 39, 40].includes(code)) return;
        event.preventDefault?.();
        if (code === 37 || code === 39) this.menu.step(code === 39 ? 1 : -1);
        else if (event.repeat) return;
        else if (code === 40) this.toPage();
        else if (code === 13 && !openMenuPage(this.menu.focused, route)) this.toPage();
        return;
      }
      const before = code === 38 && !event.repeat && !DIALOGS.some((name) => this[name]) && this.container?.querySelector(".focused");
      this.goingLeft = code === 37;
      try {
        await screen.onKeyDown.call(this, event);
      } finally {
        this.goingLeft = false;
      }
      if (before && before.isConnected && this.container?.querySelector(".focused") === before) this.toMenu();
    },

    onPointerSurfaceActivate(target, ...rest) {
      const word = target?.closest?.(".cp-menu-item");
      if (word) return openMenuPage(word.dataset.route, route);
      if (this.menu?.focused) this.toPage();
      return screen.onPointerSurfaceActivate?.call(this, target, ...rest) || false;
    },

    consumeBackRequest() {
      if (this.menu?.focused) {
        backFromMenu(route);
        return true;
      }
      if (screen.consumeBackRequest?.call(this)) return true;
      // Search goes back to the first result and then to its field before it is left.
      return screen.stepBackWithinSearch?.call(this, this.container?.querySelector(".focused")) || false;
    }
  });
}

/** The same for a page that is only read when it is first opened. */
export function routeWithTopMenu(route, chunked) {
  return { ...chunked, load: async () => withTopMenu(route, await chunked.load()) };
}
