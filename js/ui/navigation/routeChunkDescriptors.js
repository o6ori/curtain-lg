import { createChunkedRoute } from "./routeChunkLoader.js";

/** What more than one route is made of (scripts/build.mjs). */
const COMMON = "chunks/common.js";
const chunkedRoute = (name, source, exportName) => createChunkedRoute(name, source, exportName, COMMON);

export function createPlayerRoute() {
  return chunkedRoute("player", "chunks/player.js", "PlayerScreen");
}

export function createContinueWatchingRoute() {
  return chunkedRoute("continueWatching", "chunks/continueWatching.js", "ContinueWatching");
}

export function createSettingsRoute() {
  return chunkedRoute("settings", "chunks/settings.js", "SettingsScreen");
}

export function createTraktRoute() {
  return chunkedRoute("trakt", "chunks/settings.js", "TraktScreen");
}

export function createSupportersContributorsRoute() {
  return chunkedRoute(
    "supportersContributors",
    "chunks/settings.js",
    "SupportersContributorsScreen"
  );
}

export function createDetailRoute() {
  return chunkedRoute("detail", "chunks/detail.js", "MetaDetailsScreen");
}

export function createStreamRoute() {
  return chunkedRoute("stream", "chunks/stream.js", "StreamScreen");
}

export function createLibraryRoute() {
  return chunkedRoute("library", "chunks/library.js", "LibraryScreen");
}

export function createCalendarRoute() {
  return chunkedRoute("calendar", "chunks/calendar.js", "CalendarScreen");
}

export function createSearchRoute() {
  return chunkedRoute("search", "chunks/search.js", "SearchPage");
}

export function createDiscoverRoute() {
  return chunkedRoute("discover", "chunks/discover.js", "DiscoverScreen");
}

export function createCastDetailRoute() {
  return chunkedRoute("castDetail", "chunks/castDetail.js", "CastDetailScreen");
}

export function createCatalogSeeAllRoute() {
  return chunkedRoute("catalogSeeAll", "chunks/catalogSeeAll.js", "CatalogSeeAllScreen");
}

export function createTmdbEntityBrowseRoute() {
  return chunkedRoute(
    "tmdbEntityBrowse",
    "chunks/tmdbEntityBrowse.js",
    "TmdbEntityBrowseScreen"
  );
}

export function createFolderDetailRoute() {
  return chunkedRoute("folderDetail", "chunks/folderDetail.js", "FolderDetailScreen");
}

export function createCollectionsRoute() {
  return chunkedRoute("collections", "chunks/collections.js", "CollectionsScreen");
}

export function createCollectionEditorRoute() {
  return chunkedRoute(
    "collectionEditor",
    "chunks/collectionEditor.js",
    "CollectionEditorScreen"
  );
}

export function createWatchPartyRoute() {
  return chunkedRoute("watchParty", "chunks/watchParty.js", "PartyScreen");
}

export function createDebugConsoleRoute() {
  return chunkedRoute("debugConsole", "chunks/debugConsole.js", "ConsoleDebugScreen");
}

export function createPluginRoute() {
  return chunkedRoute("plugin", "chunks/plugin.js", "PluginScreen");
}

export function createPluginsRoute() {
  return chunkedRoute("plugins", "chunks/plugins.js", "PluginsScreen");
}

export function createCatalogOrderRoute() {
  return chunkedRoute("catalogOrder", "chunks/catalogOrder.js", "CatalogOrderScreen");
}

export function createAddonOrderRoute() {
  return chunkedRoute("addonOrder", "chunks/addonOrder.js", "AddonOrderScreen");
}

export function createLicensesAttributionsRoute() {
  return chunkedRoute(
    "licensesAttributions",
    "chunks/licensesAttributions.js",
    "LicensesAttributionsScreen"
  );
}
