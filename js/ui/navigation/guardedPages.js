/**
 * Pages a profile with an age limit must not simply open: on a kids profile settings, add-ons, Sports and the list of
 * sources ask for the main profile's PIN, and so does playing a title above a limit (KidsLocked.kt and
 * StreamScreenViewModel.kt on the Fire TV). The page behind it only comes up once the PIN was right.
 */
import { ProfileGuard } from "../../core/profile/profileGuard.js";
import { ProfileManager } from "../../core/profile/profileManager.js";
import { SharedCore } from "../../core/shared/sharedCore.js";
import { I18n } from "../../i18n/index.js";
import { NuvioDialog } from "../components/nuvioDialog.js";
import { askPin } from "../components/pinDialog.js";
import { Router } from "./routerState.js";

const LOCKED = [
  "settings", "plugin", "plugins", "addonOrder", "catalogOrder", "collections", "collectionEditor", "sports", "trakt", "phoneSetup", "phoneRemote",
  "debugConsole"
];
const PLAYING = ["stream", "player"];
const t = (key, values = []) => I18n.t(key, values);

const mainName = (profiles) => profiles.find((one) => String(one.id) === "1")?.name || "";

/** What stands before [route], or null. */
async function question(route, params, isBack) {
  const core = await SharedCore.ready();
  const profiles = await ProfileManager.getProfiles();
  const main = mainName(profiles);
  const kidsLock = async () =>
    (await core.kidsLocked()) ? { heading: t("kids_lock_heading", [main]), support: t("kids_lock_support"), open: () => core.openKidsLock() } : null;
  if (!PLAYING.includes(route)) return params?.forgottenPinOf ? null : kidsLock();
  const id = String(params?.itemId || "");
  if (!id) return null;
  const type = String(params.itemType || params.type || "movie");
  const refused = await core.mayPlay(id, type);
  if (!refused) return route === "stream" && params.manualSelection && !isBack ? kidsLock() : null;
  const title = params.itemTitle || params.playerTitle || params.title || "";
  const name = profiles.find((one) => String(one.id) === String(ProfileManager.getActiveProfileId()))?.name || "";
  return {
    heading: t("rating_limit_play_heading", [main]),
    support: refused.certification
      ? t("rating_limit_play_rated", [title, refused.certification, name, refused.limit])
      : t("rating_limit_play_unrated", [title, name, refused.limit]),
    // Without a PIN there is nothing to ask for, so it is only said.
    noPin: refused.hasPin ? null : t("rating_limit_play_no_pin", [main, name]),
    open: () => core.letPlay(id, type)
  };
}

function ask({ heading, support, noPin, open }, onOpen, onLeave) {
  if (noPin) {
    const dialog = new NuvioDialog({
      title: support,
      subtitle: noPin,
      buttons: [{ label: t("pause_screen_back"), key: "back", onAction: () => dialog._dismiss() }],
      onDismiss: onLeave
    });
    dialog.mount(document.body);
    return () => dialog.destroy();
  }
  return askPin({
    profileId: "1",
    heading,
    support,
    onOpen: () => {
      open();
      onOpen();
    },
    onLeave,
    onForgot: () => void Router.navigate("phoneSetup", { forgottenPinOf: "1" }, { replaceHistory: true, skipStackPush: true })
  });
}

/** Changes [screen] itself, as other parts of the app hold on to it. */
export function guardScreen(route, screen) {
  if (Object.prototype.hasOwnProperty.call(screen, "guarded")) return screen;
  const { mount, cleanup, onKeyDown, onKeyUp, consumeBackRequest, onPointerSurfaceActivate, getRouteStateKey } = screen;
  const locks = LOCKED.includes(route);
  /** What is asked right now; the page is not there while it is. */
  let held = null;
  let inside = null;
  return Object.assign(screen, {
    guarded: true,

    async mount(...args) {
      if (!ProfileGuard.limited()) return mount.apply(this, args);
      const visit = (held = { close: null });
      const node = document.getElementById(route);
      const come = async () => {
        held = null;
        if (locks) (inside = await SharedCore.ready()).kidsPageOpened();
        return mount.apply(this, args);
      };
      let found;
      try {
        found = await question(route, args[0], args[1]?.isBackNavigation);
      } catch (error) {
        // Nothing is let past because it could not be asked.
        console.error("The age limit could not be checked", error);
        found = { support: t("profile_pin_verify_error"), noPin: " " };
      }
      if (held !== visit) return undefined;
      if (!found) return come();
      if (node) node.style.display = "none";
      visit.close = ask(found, () => void come(), () => {
        if (held === visit) void Router.back();
      });
      return undefined;
    },

    cleanup(...args) {
      if (held) {
        held.close?.();
        held = null;
        return undefined;
      }
      inside?.kidsPageLeft();
      inside = null;
      return cleanup?.apply(this, args);
    },

    onKeyDown(...args) {
      return held ? undefined : onKeyDown?.apply(this, args);
    },
    onKeyUp(...args) {
      return held ? undefined : onKeyUp?.apply(this, args);
    },
    consumeBackRequest(...args) {
      return held ? false : consumeBackRequest?.apply(this, args);
    },
    /** What is not there has nothing to remember. */
    ...(getRouteStateKey && {
      getRouteStateKey(...args) {
        return held ? null : getRouteStateKey.apply(this, args);
      }
    }),
    onPointerSurfaceActivate(...args) {
      return held ? false : onPointerSurfaceActivate?.apply(this, args);
    }
  });
}

/** [routes] with the lock before those that need one. */
export function guardRoutes(routes) {
  for (const route of [...LOCKED, ...PLAYING]) {
    const page = routes[route];
    if (!page) continue;
    routes[route] = page.__nuvioChunkedRoute ? { ...page, load: async () => guardScreen(route, await page.load()) } : guardScreen(route, page);
  }
  return routes;
}
