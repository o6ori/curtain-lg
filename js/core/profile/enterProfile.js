/** Everything that has to happen when another profile is opened: from the profiles page, or by an invite to it. */
import { detailWatchedEnrichmentService } from "../../data/repository/detailWatchedEnrichmentService.js";
import { MemberAccessRepository } from "../../data/remote/supabase/memberAccessRepository.js";
import { I18n } from "../../i18n/index.js";
import { Router } from "../../ui/navigation/routerState.js";
import { ThemeManager } from "../../ui/theme/themeManager.js";
import { PluginRuntime } from "../player/pluginRuntime.js";
import { whenCalm } from "../../runtime/whenCalm.js";
import { resolveExperienceRoute } from "./experienceModeRouting.js";
import { ProfileManager } from "./profileManager.js";
import { ProfileSettingsSyncService } from "./profileSettingsSyncService.js";
import { StartupSyncService } from "./startupSyncService.js";

// shortcut: fixed 3 s wait, measured pull is ~1 s on a healthy server; tune if it is often slower.
const PROFILE_SETTINGS_PULL_WAIT_MS = 3000;
/** What was asked for on the profiles page counts this long. */
const PULLED_FOR_MS = 5 * 60 * 1000;
const pulls = new Map();

function pullSettings(profileId) {
  const id = String(profileId);
  const known = pulls.get(id);
  if (known && Date.now() - known.at < PULLED_FOR_MS) return known.whole;
  const whole = ProfileSettingsSyncService.pull(profileId).catch(() => false);
  pulls.set(id, { at: Date.now(), whole });
  return whole;
}

/** While the profiles are shown, what opening the one used last waits for is fetched already, and its Home is built. */
export function readyLastProfile() {
  if (!ProfileManager.hasEverSelectedProfile() || resolveExperienceRoute() !== "home") return;
  void pullSettings(ProfileManager.getActiveProfileId());
  whenCalm(async () => {
    if (Router.getCurrent() === "profileSelection") await (await Router.resolveRouteScreen("home"))?.prepare?.();
  }, { within: 600 });
}

export async function enterProfile(profileId) {
  // A provider started under the previous profile must not publish late
  // results into the newly selected profile's stream screen.
  PluginRuntime.cancelAll();
  await ProfileManager.setActiveProfile(profileId);
  void import("../library/libraryStatusAutomation.js")
    .then(({ scheduleLibraryStatusAutomation }) =>
      scheduleLibraryStatusAutomation(profileId)
    )
    .catch(() => {});
  // The account wins at sign-in. Load its settings before Home so an
  // edit made right after login cannot be pushed over them first, but
  // never hold the profile screen on a slow server: past the limit the
  // pull goes on in the background, as on auto-entry.
  await Promise.race([
    pullSettings(profileId),
    new Promise((resolve) => setTimeout(resolve, PROFILE_SETTINGS_PULL_WAIT_MS))
  ]);
  // Asked for again the next time: another TV may have changed them by then.
  pulls.clear();
  StartupSyncService.enableProfileScopedSync();
  detailWatchedEnrichmentService.invalidateAllCache();
  await I18n.init();
  const memberAccess = await MemberAccessRepository.getAccess().catch(() => MemberAccessRepository.getCurrentAccess());
  ThemeManager.apply({ enforceAccess: true, access: memberAccess });
  I18n.apply();
  const experienceRoute = await resolveExperienceRoute(profileId);
  void StartupSyncService.requestSyncNow({
    notifyPullCompleted: ["home", "plugins"].includes(experienceRoute)
  }).catch((error) => {
    console.warn("Profile background sync failed", error);
  });
  await Router.navigate(
    experienceRoute,
    experienceRoute === "home" ? { forceReload: true } : {},
    experienceRoute === "home" ? {} : { replaceHistory: true, skipStackPush: true }
  );
}
