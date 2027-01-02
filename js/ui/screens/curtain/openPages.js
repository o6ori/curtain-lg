/** From a page of the menu to a title or to another page. */
import { tileParams } from "../../../core/shared/tileCatalog.js";
import { requestAppExit } from "../../navigation/appExit.js";
import { Router } from "../../navigation/routerState.js";
import { loadContinueWatching } from "../../navigation/lateParts.js";

/** The collection of ServiceCards.kt. */
const SERVICES = "streaming_services";
/** The one of ScoutMixCatalogProvider: each tile is a mix of the viewer's own. */
const MIXES = "scout_mixes";
const PAGES = new Set(["home", "shows", "movies", "myList", "forYou", "sports"]);

const titleParams = (item) => ({
  itemId: item.id,
  itemType: item.type,
  fallbackTitle: item.title,
  fallbackPoster: item.poster || "",
  fallbackBackground: item.background || "",
  addonBaseUrl: item.addonBaseUrl,
  addonId: item.addonId,
  addonName: item.addonName,
  catalogType: item.catalogType
});

/** Fetches what the page of [item] will show, or with [build] has it stand ready. */
export async function prepareTitle(item, build = false) {
  if (item.type === "folder") return;
  const page = await Router.resolveRouteScreen("detail");
  try {
    if (item.entry) {
      const params = build && (await loadContinueWatching()).playParams(item.entry);
      return params ? await page?.searchFor(params) : undefined;
    }
    await (build ? page?.build(titleParams(item)) : page?.prepare(titleParams(item)));
  } catch (error) {
    console.warn("A page could not be built ahead", error?.stack || error);
  }
}

/** The remote moves on: no page is built any further. */
export function leaveTitle() {
  const page = Router.routes.detail;
  page?.stopBuilding?.();
}

export function openTitle(item) {
  if (item.type === "folder" && item.collection.id === SERVICES)
    return Router.navigate("service", { service: item.id });
  if (item.type === "folder" && item.collection.id === MIXES) return Router.navigate("scout", { page: "mix", id: item.id });
  if (item.type === "folder")
    return Router.navigate("catalogSeeAll", tileParams(item.collection, item.folder));
  if (item.entry) return loadContinueWatching().then((part) => part.open(item.entry));
  return Router.navigate("detail", titleParams(item));
}

/** Starts the film, or the episode that comes next, by way of the title's page: Back from the film leads there. */
export const playTitle = (item) => (item.entry || item.type === "folder" ? openTitle(item) : Router.navigate("detail", { ...titleParams(item), playOnLoad: true }));

/** From one page of the menu to another nothing is left behind; the other pages come back to where they were opened. */
export function openMenuPage(route, here) {
  if (route === here) return false;
  void Router.navigate(
    route,
    {},
    PAGES.has(route) && PAGES.has(here) ? { skipStackPush: true, replaceHistory: true } : {}
  );
  return true;
}

/** Back in the menu: first to Home, and from there out of the app. */
export function backFromMenu(here) {
  if (here === "home") requestAppExit();
  else void Router.navigate("home", {}, { skipStackPush: true, replaceHistory: true });
}
