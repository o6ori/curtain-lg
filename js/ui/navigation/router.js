import { createCurtainPage } from "../screens/curtain/curtainPage.js";
import { routeWithTopMenu } from "../screens/curtain/withTopMenu.js";
import { FirstRunScreen } from "../screens/setup/firstRunScreen.js";
import { PhoneRemoteScreen } from "../screens/setup/phoneRemoteScreen.js";
import { PhoneSetupScreen } from "../screens/setup/phoneSetupScreen.js";
import { ForYouPage } from "../screens/curtain/forYouPage.js";
import { ScoutPage } from "../screens/curtain/scoutPage.js";
import { ServicePage } from "../screens/curtain/servicePage.js";
import { MyListPage } from "../screens/curtain/myListPage.js";
import { SportsPage } from "../screens/curtain/sportsPage.js";
import { SignInScreen } from "../screens/account/signInScreen.js";
import { ProfileSelectionScreen } from "../../core/profile/profileSelectionScreen.js";
import { ExperienceModeSelectionScreen } from "../screens/onboarding/experienceModeSelectionScreen.js";
import { EssentialAddonSetupScreen } from "../screens/onboarding/essentialAddonSetupScreen.js";
import { Platform } from "../../platform/index.js";
import { TizenCapabilities } from "../../platform/tizen/tizenCapabilities.js";
import { markBootTiming } from "../../core/diagnostics/bootTiming.js";
import { RouteStateStore } from "./routeStateStore.js";
import { Router } from "./routerState.js";
import { LocalStore } from "../../core/storage/localStore.js";

import { createRouterMethods01 } from "./routerMethods-01-get-route-state-key.js";
import { createRouterMethods02 } from "./routerMethods-02-complete-route-return-back-guard.js";
import { createRouterMethods03 } from "./routerMethods-03-back.js";
import {
  createPlayerRoute,
  createSettingsRoute,
  createTraktRoute,
  createSupportersContributorsRoute,
  createDetailRoute,
  createStreamRoute,
  createLibraryRoute,
  createCalendarRoute,
  createSearchRoute,
  createDiscoverRoute,
  createCastDetailRoute,
  createCatalogSeeAllRoute,
  createTmdbEntityBrowseRoute,
  createFolderDetailRoute,
  createCollectionsRoute,
  createCollectionEditorRoute,
  createWatchPartyRoute,
  createDebugConsoleRoute,
  createPluginRoute,
  createPluginsRoute,
  createCatalogOrderRoute,
  createAddonOrderRoute,
  createLicensesAttributionsRoute
} from "./routeChunkDescriptors.js";
import { guardRoutes } from "./guardedPages.js";
import { dismissTopDialog } from "../components/openDialogs.js";
import { openPendingLaunchDeepLink } from "../../core/deeplink/launchDeepLink.js";

export {
  dismissTopDialog,
  Router,
  SignInScreen,
  ProfileSelectionScreen,
  ExperienceModeSelectionScreen,
  EssentialAddonSetupScreen,
  Platform,
  TizenCapabilities,
  RouteStateStore,
  LocalStore,
  ROUTER_PERF_DEBUG,
  routerPerfNow,
  logRouterPerf,
  markBootTiming,
  NON_BACKSTACK_ROUTES,
  openPendingLaunchDeepLink,
  WEBOS_RESUME_ROUTE_KEY,
  WEBOS_RESUME_ROUTE_TTL_MS,
  TIZEN_ROUTE_RETURN_BACK_GUARD_MS,
  WEBOS_NON_RESTORABLE_ROUTES,
  getStackEntryRoute,
  getStackEntryParams,
  resolvePendingHistoryReturnParams
};
const ROUTER_PERF_DEBUG = Boolean(
  globalThis.__NUVIO_DEBUG_ROUTER_PERF__ || globalThis.__NUVIO_DEBUG_HOME_PERF__
);

function routerPerfNow() {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

function logRouterPerf(stage, data = {}) {
  if (!ROUTER_PERF_DEBUG) {
    return;
  }
  try {
    console.info(`[router-perf] ${stage}`, data);
  } catch (_) {}
}

const NON_BACKSTACK_ROUTES = new Set([
  "profileSelection",
  "signIn",
  "experienceModeSelection",
  "essentialAddonSetup"
]);
const WEBOS_RESUME_ROUTE_KEY = "webos_last_resume_route";
const WEBOS_RESUME_ROUTE_TTL_MS = 20 * 60 * 1000;
const TIZEN_ROUTE_RETURN_BACK_GUARD_MS = 700;
const WEBOS_NON_RESTORABLE_ROUTES = new Set([
  ...NON_BACKSTACK_ROUTES,
  "debugConsole",
  "firstRun",
  "phoneSetup",
  "phoneRemote",
  "plugin",
  "plugins",
  "catalogOrder",
  "addonOrder",
  "collections",
  "collectionEditor",
  "detail",
  "player",
  "stream",
  "watchParty"
]);

function getStackEntryRoute(entry) {
  return typeof entry === "string" ? entry : String(entry?.route || "");
}

function getStackEntryParams(entry) {
  return typeof entry === "string" ? {} : entry?.params || {};
}

function resolvePendingHistoryReturnParams(pending, state, stackEntry) {
  const stackParams = getStackEntryParams(stackEntry);
  const historyParams = state?.params && typeof state.params === "object" ? state.params : {};
  const pendingParams = pending?.params && typeof pending.params === "object" ? pending.params : {};

  // The pending params come from the live source route (for example the
  // player's current resume position). Browser history can still contain the
  // older params captured when that route was originally opened, so preserve
  // its untouched fields but let the explicit return params win.
  return {
    ...(stackParams && typeof stackParams === "object" ? stackParams : {}),
    ...historyParams,
    ...pendingParams
  };
}

Object.assign(Router, {
  current: null,
  currentParams: {},
  stack: [],
  historyInitialized: false,
  webOsHomeBackGuardInitialized: false,
  popstateBound: false,
  suppressPopstateUntil: 0,
  skipConsumeNextPopstate: false,
  ignoreNextPopstate: false,
  routeReturnBackGuardActive: false,
  routeReturnBackGuardUntil: 0,
  routeReturnBackGuardNavigationId: 0,
  pendingHistoryReturn: null,
  pendingPostPlayNavigation: null,
  routes: guardRoutes({
    home: createCurtainPage("home"),
    shows: createCurtainPage("shows"),
    movies: createCurtainPage("movies"),
    myList: MyListPage,
    forYou: ForYouPage,
    sports: SportsPage,
    scout: ScoutPage,
    service: ServicePage,
    firstRun: FirstRunScreen,
    phoneSetup: PhoneSetupScreen,
    phoneRemote: PhoneRemoteScreen,
    player: createPlayerRoute(),
    signIn: SignInScreen,
    profileSelection: ProfileSelectionScreen,
    experienceModeSelection: ExperienceModeSelectionScreen,
    essentialAddonSetup: EssentialAddonSetupScreen,
    detail: createDetailRoute(),
    library: createLibraryRoute(),
    calendar: createCalendarRoute(),
    search: createSearchRoute(),
    discover: createDiscoverRoute(),
    settings: routeWithTopMenu("settings", createSettingsRoute()),
    debugConsole: createDebugConsoleRoute(),
    trakt: createTraktRoute(),
    supportersContributors: createSupportersContributorsRoute(),
    licensesAttributions: createLicensesAttributionsRoute(),
    plugin: createPluginRoute(),
    plugins: createPluginsRoute(),
    catalogOrder: createCatalogOrderRoute(),
    addonOrder: createAddonOrderRoute(),
    stream: createStreamRoute(),
    castDetail: createCastDetailRoute(),
    catalogSeeAll: createCatalogSeeAllRoute(),
    tmdbEntityBrowse: createTmdbEntityBrowseRoute(),
    folderDetail: createFolderDetailRoute(),
    collections: createCollectionsRoute(),
    collectionEditor: createCollectionEditorRoute(),
    watchParty: createWatchPartyRoute()
  }),
  ...createRouterMethods01(),
  ...createRouterMethods02(),
  ...createRouterMethods03()
});
