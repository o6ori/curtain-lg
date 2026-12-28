/** From a page of the menu to a title or to another page. */
import { tileParams } from "../../../core/shared/tileCatalog.js";
import { requestAppExit } from "../../navigation/appExit.js";
import { Router } from "../../navigation/routerState.js";
import { loadContinueWatching } from "../../navigation/lateParts.js";

/** The collection of ServiceCards.kt. */
const SERVICES = "streaming_services";
/** The one of ScoutMixCatalogProvider: each tile is a mix of the viewer's own. */
const MIXES = "scout_mixes";
const PAGES = new Set(["home", "shows", "movies", "forYou", "sports"]);

export function openTitle(item) {
  if (item.type === "folder" && item.collection.id === SERVICES)
    return Router.navigate("service", { service: item.id });
  if (item.type === "folder" && item.collection.id === MIXES) return Router.navigate("scout", { page: "mix", id: item.id });
  if (item.type === "folder")
    return Router.navigate("catalogSeeAll", tileParams(item.collection, item.folder));
  if (item.entry) return loadContinueWatching().then((part) => part.open(item.entry));
  return Router.navigate("detail", {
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
}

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
