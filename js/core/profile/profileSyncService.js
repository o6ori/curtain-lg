import { isLink, joinProfiles, keepOwnSourceChoices } from "../account/accountRules.js";
import { AccountLink } from "../account/accountLink.js";
import { saveSafetyCopy } from "../account/safetyCopy.js";
import { savedLibraryRepository } from "../../data/repository/savedLibraryRepository.js";
import { markWatchedItemsNew } from "./watchedItemsSyncService.js";
import { AuthManager } from "../auth/authManager.js";
import { SessionStore } from "../storage/sessionStore.js";
import { isSyncBackoffActive } from "../sync/syncBackoffPolicy.js";
import { ProfileGuard } from "./profileGuard.js";
import { MAX_PROFILES, ProfileManager } from "./profileManager.js";
import { SupabaseApi } from "../../data/remote/supabase/supabaseApi.js";

const PULL_RPC = "sync_pull_profiles";
const PUSH_RPC = "sync_push_profiles";
const DELETE_PROFILE_DATA_RPC = "sync_delete_profile_data";
const PROFILE_PULL_MIN_INTERVAL_MS = 10_000;
let lastPullStatus = "idle";
let lastPullError = null;
let pullInFlight = null;
let lastPulledUserKey = null;
let lastPulledAtMs = 0;
let lastPulledProfiles = [];

function currentAuthUserKey() {
  const token = String(SessionStore.accessToken || "");
  try {
    const [, payload] = token.split(".");
    if (payload && typeof atob === "function") {
      const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
      const subject = String(JSON.parse(atob(padded))?.sub || "").trim();
      if (subject) {
        return subject;
      }
    }
  } catch (_) {
    // Fall back to the token itself so two sessions cannot share freshness.
  }
  return token || "authenticated";
}

function readBooleanFlag(...values) {
  const value = values.find((candidate) => candidate !== undefined && candidate !== null);
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1";
  }
  return false;
}

function mapProfileRow(row = {}) {
  const profileIndex = Number(row.profile_index || row.profileIndex || row.id || 1);
  const normalizedIndex =
    Number.isFinite(profileIndex) && profileIndex > 0 ? Math.trunc(profileIndex) : 1;
  return {
    id: String(normalizedIndex),
    profileIndex: normalizedIndex,
    name: row.name || `Profile ${normalizedIndex}`,
    avatarColorHex: row.avatar_color_hex || row.avatarColorHex || "#1E88E5",
    avatarId: row.avatar_id || row.avatarId || null,
    avatarUrl: row.avatar_url || row.avatarUrl || null,
    profileBackgroundId:
      String(row.profile_background_id || row.profileBackgroundId || "").trim() || null,
    profileBackgroundUrl: row.profile_background_url || row.profileBackgroundUrl || null,
    usesPrimaryAddons: readBooleanFlag(row.uses_primary_addons, row.usesPrimaryAddons),
    usesPrimaryPlugins: readBooleanFlag(row.uses_primary_plugins, row.usesPrimaryPlugins),
    isPrimary: readBooleanFlag(row.is_primary, row.isPrimary) || normalizedIndex === 1
  };
}

const own = (address) => {
  const url = String(address || "").trim();
  return url && !isLink(url) ? url : null;
};

async function sendProfiles(profiles) {
  await SupabaseApi.rpc(
    PUSH_RPC,
    {
      p_client_max_profiles: MAX_PROFILES,
      p_profiles: profiles.map((profile) => ({
        profile_index: Number(profile.id),
        name: profile.name,
        avatar_color_hex: profile.avatarColorHex || "#1E88E5",
        avatar_id: own(profile.avatarUrl) ? null : profile.avatarId || null,
        avatar_url: own(profile.avatarUrl),
        profile_background_id: String(profile.profileBackgroundId || "").trim() || null,
        profile_background_url: own(profile.profileBackgroundUrl)
      }))
    },
    true
  );
  // Changed again meanwhile: that is still to be sent.
  if (JSON.stringify(await ProfileManager.getProfiles()) === JSON.stringify(profiles)) AccountLink.noteProfilesChanged(false);
}

async function removeFromAccount(id) {
  await SupabaseApi.rpc(DELETE_PROFILE_DATA_RPC, { p_profile_id: Number(id) }, true);
  AccountLink.forgetRemoved(id);
}

/** Changes made while the server was out of reach, before the account's list replaces this TV's. */
async function sendWhatIsWaiting(account) {
  if (!AccountLink.hasJoined(account)) return;
  for (const id of AccountLink.removedProfiles()) await removeFromAccount(id);
  if (AccountLink.profilesChanged()) await sendProfiles(await ProfileManager.getProfiles());
}

const replaceProfiles = async (profiles) => {
  if (!(await ProfileManager.replaceProfiles(profiles))) throw new Error("Invalid remote profile list");
  return profiles;
};

/** Makes [remote] the list of this TV; the first time, this TV's own profiles are added to it. */
async function takeOver(remote, account) {
  const local = await ProfileManager.getProfiles();
  if (AccountLink.hasJoined(account)) {
    // A list that is empty was never one: the main profile can't be removed.
    return remote.length ? replaceProfiles(keepOwnSourceChoices(remote, local)) : [];
  }
  const { profiles, addsToAccount, replaced } = joinProfiles(local, remote);
  if (addsToAccount) await sendProfiles(profiles);
  if (replaced.length) {
    if (!(await saveSafetyCopy("profiles whose place belongs to somebody else in the account"))) {
      throw new Error("No copy of the replaced profiles could be kept");
    }
    for (const { id } of replaced) await ProfileGuard.forgetProfile(id).catch(() => null);
    await replaceProfiles(profiles.filter(({ id }) => !replaced.some((one) => one.id === id)));
  }
  await replaceProfiles(profiles);
  for (const { id } of local) {
    if (replaced.some((one) => one.id === id)) continue;
    markWatchedItemsNew(Number(id));
    await savedLibraryRepository.markAllPending(id);
  }
  AccountLink.join(account);
  return profiles;
}

export const ProfileSyncService = {
  getLastPullStatus() {
    return lastPullStatus;
  },

  getLastPullError() {
    return lastPullError;
  },

  async pull(force = false) {
    if (isSyncBackoffActive()) {
      lastPullStatus = "deferred";
      lastPullError = null;
      return [];
    }
    if (pullInFlight) {
      return pullInFlight;
    }

    let requestPromise = null;
    requestPromise = (async () => {
      lastPullStatus = "loading";
      lastPullError = null;
      try {
        if (!AuthManager.isAuthenticated) {
          lastPullStatus = "signed-out";
          return [];
        }
        const userKey = currentAuthUserKey();
        const now = Date.now();
        if (
          !force &&
          lastPulledUserKey === userKey &&
          lastPulledAtMs > 0 &&
          now >= lastPulledAtMs &&
          now - lastPulledAtMs < PROFILE_PULL_MIN_INTERVAL_MS
        ) {
          lastPullStatus = "ok";
          return [...lastPulledProfiles];
        }
        await sendWhatIsWaiting(userKey);
        const rows = await SupabaseApi.rpc(PULL_RPC, {}, true);
        if (
          !AuthManager.isAuthenticated ||
          isSyncBackoffActive() ||
          currentAuthUserKey() !== userKey
        ) {
          lastPullStatus = "deferred";
          return [];
        }
        if (
          !Array.isArray(rows) ||
          rows.some((row) => {
            const raw = row?.profile_index ?? row?.profileIndex ?? row?.id;
            const id = Number(raw);
            return (
              !["number", "string"].includes(typeof raw) ||
              !Number.isInteger(id) ||
              id < 1 ||
              id > MAX_PROFILES
            );
          })
        )
          throw new Error("Invalid remote profile list");
        const profiles = await takeOver(rows.map((row) => mapProfileRow(row)), userKey);
        if (currentAuthUserKey() === userKey) {
          lastPulledUserKey = userKey;
          lastPulledAtMs = Date.now();
          lastPulledProfiles = [...profiles];
        }
        lastPullStatus = "ok";
        return profiles;
      } catch (error) {
        lastPullStatus = "error";
        lastPullError = error;
        console.warn("Profile sync pull failed", error);
        return [];
      }
    })();
    pullInFlight = requestPromise;
    try {
      return await requestPromise;
    } finally {
      if (pullInFlight === requestPromise) {
        pullInFlight = null;
      }
    }
  },

  /** Sends this TV's profiles. A change that cannot be sent now is remembered and goes out before the next pull. */
  async push() {
    if (AccountLink.hasJoined(currentAuthUserKey())) AccountLink.noteProfilesChanged(true);
    if (isSyncBackoffActive() || !AuthManager.isAuthenticated) return false;
    // Before the two lists are one, sending this TV's could put somebody else's name in a place of the account.
    if (!AccountLink.hasJoined(currentAuthUserKey())) return false;
    try {
      await sendProfiles(await ProfileManager.getProfiles());
      return true;
    } catch (error) {
      console.warn("Profile sync push failed", error);
      return false;
    }
  },

  // PINs stay on this TV: profileGuard.js keeps them, with or without an account.

  async pullProfileLockStates() {
    await ProfileGuard.start();
    return ProfileGuard.pins();
  },

  getCachedProfileLockStates: () => ProfileGuard.pins(),

  async setProfilePin(profileId, pin, currentPin = null) {
    return ProfileGuard.setPin(profileId, pin, currentPin).catch(() => false);
  },

  async clearProfilePin(profileId, currentPin = null) {
    return ProfileGuard.clearPin(profileId, currentPin).catch(() => false);
  },

  /** null when it can't be checked. */
  async verifyProfilePin(profileId, pin) {
    return ProfileGuard.checkPin(profileId, pin).catch(() => null);
  },

  async deleteProfileData(profileId) {
    if (!AccountLink.hasJoined(currentAuthUserKey())) return false;
    AccountLink.noteRemoved(profileId);
    if (!AuthManager.isAuthenticated || isSyncBackoffActive()) return false;
    try {
      await removeFromAccount(profileId);
      return true;
    } catch (error) {
      console.warn("Delete remote profile data failed", error);
      return false;
    }
  }
};
