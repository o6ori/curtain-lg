import { withOwnThings } from "../account/accountRules.js";
import { AuthManager } from "../auth/authManager.js";
import { SupabaseApi } from "../../data/remote/supabase/supabaseApi.js";
import { LocalStore } from "../storage/localStore.js";
import { CollectionsStore } from "../../data/local/collectionsStore.js";
import { ProfileManager } from "./profileManager.js";
import { getSyncBackoffRemainingMs, isSyncBackoffActive } from "../sync/syncBackoffPolicy.js";
import { registerSessionTeardownHandler } from "../auth/sessionLifecycle.js";

const PULL_RPC = "sync_pull_collections";
const PUSH_RPC = "sync_push_collections";
const PUSH_DEBOUNCE_MS = 500;
/** The profiles whose collections were changed here and not sent yet, with how often. */
const WAITING_KEY = "collectionsPendingPush";
let lastPullFailed = false;

const waiting = (id) => (LocalStore.get(WAITING_KEY, null) || {})[id] || 0;

function setWaiting(id, times) {
  const { [id]: _old, ...others } = LocalStore.get(WAITING_KEY, null) || {};
  LocalStore.set(WAITING_KEY, times ? { ...others, [id]: times } : others);
}

function resolveProfileId(profileId = null) {
  const raw = Number(profileId ?? ProfileManager.getActiveProfileId() ?? 1);
  if (Number.isFinite(raw) && raw > 0) {
    return Math.trunc(raw);
  }
  return 1;
}

function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableStringify(entry)).join(",")}]`;
  }
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function parseRemoteCollectionsPayload(blob = null) {
  const raw = blob?.collections_json ?? blob?.collectionsJson ?? blob ?? [];
  if (typeof raw === "string") {
    return CollectionsStore.importFromJson(raw);
  }
  try {
    return CollectionsStore.importFromJson(JSON.stringify(raw));
  } catch (_) {
    return [];
  }
}

export const CollectionSyncService = {
  syncingFromRemoteProfiles: new Set(),
  pushTimers: new Map(),

  getLastPullFailed() {
    return lastPullFailed;
  },
  syncGeneration: 0,

  isSyncingFromRemote(profileId = null) {
    return this.syncingFromRemoteProfiles.has(resolveProfileId(profileId));
  },

  async push(profileId = null) {
    if (!AuthManager.isAuthenticated || isSyncBackoffActive()) {
      return false;
    }
    const resolvedProfileId = resolveProfileId(profileId);
    const sent = waiting(resolvedProfileId);
    try {
      const collectionsPayload = CollectionsStore.exportCurrentProfilePayload(resolvedProfileId);
      await SupabaseApi.rpc(
        PUSH_RPC,
        {
          p_profile_id: resolvedProfileId,
          p_collections_json: collectionsPayload
        },
        true
      );
      if (sent && waiting(resolvedProfileId) === sent) setWaiting(resolvedProfileId, 0);
      return true;
    } catch (error) {
      console.warn("Collection sync push failed", error);
      return false;
    }
  },

  async pull(profileId = null) {
    lastPullFailed = false;
    if (!AuthManager.isAuthenticated || isSyncBackoffActive()) {
      return false;
    }
    const resolvedProfileId = resolveProfileId(profileId);
    if (waiting(resolvedProfileId)) {
      // A change that could not be sent goes out before the account's copy would undo it.
      lastPullFailed = !(await this.push(resolvedProfileId));
      return false;
    }
    try {
      const rows = await SupabaseApi.rpc(
        PULL_RPC,
        {
          p_profile_id: resolvedProfileId
        },
        true
      );
      const blob = Array.isArray(rows) ? rows[0] || null : rows || null;
      const localCollections = CollectionsStore.getForProfile(resolvedProfileId);
      if (!blob) {
        // The account has none yet: this TV's are the first.
        if (localCollections.length) await this.push(resolvedProfileId);
        return false;
      }
      // A change made while the answer was on its way.
      if (waiting(resolvedProfileId)) return false;

      const remoteCollections = withOwnThings(parseRemoteCollectionsPayload(blob), localCollections);
      const localText = stableStringify(localCollections);
      if (stableStringify(remoteCollections) === localText) {
        return false;
      }

      this.syncingFromRemoteProfiles.add(resolvedProfileId);
      try {
        CollectionsStore.replaceForProfile(resolvedProfileId, remoteCollections, {
          silentSync: true
        });
      } finally {
        this.syncingFromRemoteProfiles.delete(resolvedProfileId);
      }
      // A full storage area can reject the write. The old value would then stay
      // in place while the pull reported success, so wait for the durable write
      // and verify it actually landed before reporting success.
      const saved = await CollectionsStore.flush();
      if (
        saved === false ||
        stableStringify(CollectionsStore.getForProfile(resolvedProfileId)) === localText
      ) {
        lastPullFailed = true;
        console.warn("Collection sync pull could not be saved on this device");
        return false;
      }
      return true;
    } catch (error) {
      lastPullFailed = true;
      console.warn("Collection sync pull failed", error);
      return false;
    }
  },

  triggerPush(profileId = null, delayMs = PUSH_DEBOUNCE_MS, isRetry = false) {
    if (!AuthManager.isAuthenticated) {
      return;
    }
    const resolvedProfileId = resolveProfileId(profileId);
    if (this.isSyncingFromRemote(resolvedProfileId)) {
      return;
    }
    if (!isRetry) setWaiting(resolvedProfileId, waiting(resolvedProfileId) + 1);
    const generation = this.syncGeneration;
    const existingTimer = this.pushTimers.get(resolvedProfileId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }
    const cooldownMs = getSyncBackoffRemainingMs();
    const effectiveDelayMs = Math.max(
      PUSH_DEBOUNCE_MS,
      Number(delayMs) || 0,
      cooldownMs > 0 ? cooldownMs + 50 : 0
    );
    const timerId = setTimeout(async () => {
      if (generation !== this.syncGeneration) {
        return;
      }
      this.pushTimers.delete(resolvedProfileId);
      const didPush = await this.push(resolvedProfileId);
      if (generation === this.syncGeneration && !didPush && isSyncBackoffActive()) {
        this.triggerPush(resolvedProfileId, getSyncBackoffRemainingMs() + 50, true);
      }
    }, effectiveDelayMs);
    this.pushTimers.set(resolvedProfileId, timerId);
  }
};

registerSessionTeardownHandler?.(() => {
  CollectionSyncService.syncGeneration += 1;
  CollectionSyncService.pushTimers.forEach((timerId) => clearTimeout(timerId));
  CollectionSyncService.pushTimers.clear();
  CollectionSyncService.syncingFromRemoteProfiles.clear();
  // In-flight RPCs are tracked and drained centrally by sessionLifecycle.
  return true;
});
