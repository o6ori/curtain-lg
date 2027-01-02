/** The words at the top of every page: search, the pages, settings and the time, with the profile at the left. */
import { pointAt } from "../../navigation/parked.js";
import { cssPicture } from "./pictures.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { PrivateViewing } from "../../../core/privacy/privateViewing.js";
import { ForYouMenu } from "./forYouMenu.js";
import { SportsMenu } from "./sportsMenu.js";
import { I18n } from "../../../i18n/index.js";
import {
  getSidebarProfileState,
  iconMarkup,
  ROOT_SIDEBAR_ITEMS
} from "../../components/sidebarNavigation.js";

const icon = (route) =>
  iconMarkup(
    ROOT_SIDEBAR_ITEMS.find((item) => item.route === route),
    "cp-icon"
  );

const ITEMS = [
  { route: "profileSelection", side: "left" },
  { route: "search", side: "middle", icon: "search", label: ["nav_search", "Search"] },
  { route: "home", side: "middle", label: ["nav_home", "Home"] },
  { route: "shows", side: "middle", label: ["nav_shows", "Shows"] },
  { route: "movies", side: "middle", label: ["nav_movies", "Movies"] },
  { route: "myList", side: "middle", label: ["nav_my_list", "My List"] },
  { route: "forYou", side: "middle", label: ["nav_for_you", "For You"], shown: ForYouMenu.shown },
  { route: "sports", side: "middle", label: ["nav_sports", "Sports"], shown: SportsMenu.shown },
  { route: "settings", side: "right", icon: "settings", label: ["nav_settings", "Settings"] }
];

const make = (className) => {
  const node = document.createElement("div");
  node.className = className;
  return node;
};

export class TopMenu {
  constructor(here) {
    this.here = here;
    this.node = make("cp-menu");
    const sides = {
      left: make("cp-menu-side left"),
      middle: make("cp-menu-middle"),
      right: make("cp-menu-side right")
    };
    this.items = ITEMS.map((item) => {
      const node = make(
        `cp-menu-item${item.icon ? " icon" : ""}${item.side === "right" ? " small" : ""}${item.route === here ? " here" : ""}`
      );
      node.dataset.route = item.route;
      if (item.icon) node.innerHTML = icon(item.icon);
      else if (item.label)
        node.textContent = I18n.t(item.label[0], {}, { fallback: item.label[1] });
      if (item.label)
        node.setAttribute("aria-label", I18n.t(item.label[0], {}, { fallback: item.label[1] }));
      sides[item.side].append(node);
      return { route: item.route, node, shown: item.shown };
    });
    const profile = this.items[0].node;
    profile.classList.add("profile");
    this.avatar = make("cp-avatar");
    this.privately = make("cp-private");
    this.privately.textContent = I18n.t("private_viewing_mark");
    profile.append(this.avatar, make("cp-arrow"));
    sides.right.prepend(this.privately);
    this.clock = make("cp-clock");
    sides.right.append(this.clock);
    this.node.append(sides.left, sides.middle, sides.right);
    this.at = -1;
  }

  start() {
    const tick = () => {
      this.clock.textContent = new Date().toLocaleTimeString(I18n.getLocale(), {
        hour: "numeric",
        minute: "2-digit"
      });
    };
    tick();
    this.timer = setInterval(tick, 10_000);
    void this.showProfile();
    const mark = () => this.privately.classList.toggle("absent", !PrivateViewing.now());
    mark();
    this.stopMarking = PrivateViewing.watch(mark);
    this.showItems();
    const stops = [SportsMenu, ForYouMenu].map((menu) => menu.watch(() => this.showItems()));
    this.stopWatching = () => stops.forEach((stop) => stop());
  }

  stop() {
    clearInterval(this.timer);
    this.stopWatching?.();
    this.stopMarking?.();
    this.blur();
  }

  async showProfile() {
    const id = ProfileManager.getActiveProfileId();
    const profile = await getSidebarProfileState().catch(() => null);
    if (!profile || id !== ProfileManager.getActiveProfileId()) return;
    const picture = profile.activeProfileAvatarUrl;
    this.avatar.textContent = picture ? "" : profile.activeProfileInitial;
    this.avatar.style.backgroundColor = profile.activeProfileColorHex;
    this.avatar.style.backgroundImage = cssPicture(picture || "");
  }

  /** Some pages are only there once there is something for them; the page that is open stays in any case. */
  showItems() {
    this.items.forEach((item) => {
      item.hidden = Boolean(item.shown && !item.shown() && item.route !== this.here);
      item.node.classList.toggle("absent", item.hidden);
    });
    if (this.items[this.at]?.hidden) this.focus();
  }

  get focused() {
    return this.items[this.at]?.route || null;
  }

  focus(route = this.here) {
    this.move(
      Math.max(
        0,
        this.items.findIndex((item) => item.route === route)
      )
    );
  }

  blur() {
    this.move(-1);
  }

  move(to) {
    this.items[this.at]?.node.classList.remove("focused");
    this.at = to;
    this.items[to]?.node.classList.add("focused");
    pointAt(this.items[to]?.route || null);
  }

  step(by) {
    let next = this.at + by;
    while (this.items[next]?.hidden) next += by;
    if (this.items[next]) this.move(next);
  }
}
