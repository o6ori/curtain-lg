import { AuthState } from "./authState.js";
import { clearAccountLocalData, hasAccountLocalData } from "./accountLocalDataReset.js";
import { AccountLink } from "../account/accountLink.js";
import { SessionStore } from "../storage/sessionStore.js";
import { SessionBackupStore } from "../storage/sessionBackupStore.js";
import { fetchSupabaseAuth } from "./supabaseAuthFetch.js";
import { resetSyncBackoff } from "../sync/syncBackoffPolicy.js";
import { PluginCodeStore } from "../../data/local/pluginCodeStore.js";
import { HomeCatalogSnapshotStore } from "../../data/local/homeCatalogSnapshotStore.js";
import { CollectionsStore } from "../../data/local/collectionsStore.js";
import { ServerConfigurationStore } from "../../data/local/serverConfigurationStore.js";
import {
  notifySessionTeardownHandlers,
  waitForPendingSessionRequests
} from "./sessionLifecycle.js";

function createAbortController() {
  return typeof AbortController === "function" ? new AbortController() : null;
}

function publishableKey() {
  return String(ServerConfigurationStore.getActive()?.publishableKey || "").trim();
}

function parseResponseError(response, fallback = "Request failed") {
  return response
    .text()
    .catch(() => "")
    .then((body) => {
      const raw = String(body || "").trim();
      if (!raw) {
        return response.status ? `HTTP ${response.status}` : fallback;
      }
      try {
        const parsed = JSON.parse(raw);
        const message = [
          parsed?.msg,
          parsed?.message,
          parsed?.error_description,
          parsed?.error,
          parsed?.hint
        ].find((value) => typeof value === "string" && value.trim());
        if (message) {
          return response.status ? `HTTP ${response.status}: ${message.trim()}` : message.trim();
        }
      } catch (_) {
        // Keep the server's plain-text response below.
      }
      return response.status ? `HTTP ${response.status}: ${raw}` : raw;
    });
}

function isJwtLike(token) {
  const value = String(token || "").trim();
  return value.split(".").length === 3;
}

function decodeJwtPayload(token) {
  try {
    const [, payload] = String(token || "").split(".");
    if (!payload) {
      return null;
    }
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function isJwtExpired(token, leewaySeconds = 30) {
  if (!isJwtLike(token)) {
    return true;
  }
  const payload = decodeJwtPayload(token);
  const exp = Number(payload?.exp || 0);
  if (!Number.isFinite(exp) || exp <= 0) {
    return false;
  }
  const nowSeconds = Math.floor(Date.now() / 1000);
  return exp <= nowSeconds + leewaySeconds;
}

function activeBackendUrl() {
  return String(ServerConfigurationStore.getActive()?.backendUrl || "")
    .trim()
    .replace(/\/+$/, "")
    .toLowerCase();
}

function decodeJwtClaims(token) {
  if (!isJwtLike(token)) {
    return null;
  }
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const sub = String(payload.sub || "").trim();
  const iat = Number(payload.iat || 0);
  const exp = Number(payload.exp || 0);
  return {
    sub,
    iat: Number.isFinite(iat) && iat > 0 ? iat : 0,
    exp: Number.isFinite(exp) && exp > 0 ? exp : 0
  };
}

function isBackupTokenStrictlyNewer(backupToken, localToken) {
  const backupClaims = decodeJwtClaims(backupToken);
  const localClaims = decodeJwtClaims(localToken);
  if (!backupClaims?.sub || !localClaims?.sub || backupClaims.sub !== localClaims.sub) {
    return false;
  }
  if (backupClaims.iat > 0 && localClaims.iat > 0) {
    return backupClaims.iat > localClaims.iat;
  }
  return backupClaims.exp > 0 && localClaims.exp > 0 && backupClaims.exp > localClaims.exp;
}

const INVALID_REFRESH_MARKERS = [
  "invalid refresh token",
  "refresh token is not valid",
  "refresh token not found",
  "refresh_token_not_found",
  "invalid_grant",
  "session not found",
  "session_not_found",
  "invalid session"
];

function isInvalidRefreshResponse(status, body) {
  if (![400, 401, 403].includes(Number(status || 0))) {
    return false;
  }
  const normalizedBody = String(body || "").toLowerCase();
  return INVALID_REFRESH_MARKERS.some((marker) => normalizedBody.includes(marker));
}

class AuthManagerClass {
  constructor() {
    this.state = AuthState.LOADING;
    /** Set when somebody chose to sign out on this TV, until the next sign-in. */
    this.signedOutByPerson = false;
    this.listeners = [];
    this.sessionTeardownListeners = new Set();
    this.sessionAbortController = createAbortController();
    this.sessionGeneration = 0;
    this.serverSwitchGeneration = 0;
    this.cachedEffectiveUserId = null;
    this.cachedEffectiveUserSourceUserId = null;
    this.refreshPromise = null;
    this.lastRefreshFailureKind = null;
    this.teardownPromise = null;
    this.teardownHadAccountSession = false;
    this.teardownWillClearAccountData = false;
  }

  // ------------------------------------
  // SUBSCRIBE (equivalente StateFlow)
  // ------------------------------------
  subscribe(listener) {
    this.listeners.push(listener);
    listener(this.state);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  setState(newState) {
    if (newState === AuthState.AUTHENTICATED && this.sessionAbortController?.signal?.aborted) {
      this.sessionAbortController = createAbortController();
    }
    this.state = newState;
    if (newState === AuthState.AUTHENTICATED) {
      this.signedOutByPerson = false;
      AccountLink.own(this.getUserId());
    } else if (newState === AuthState.SIGNED_OUT) AccountLink.leave();
    [...this.listeners].forEach((listener) => {
      try {
        listener(newState);
      } catch (error) {
        console.warn("Auth state listener failed", error);
      }
    });
  }

  async commitAuthenticatedSession({
    accessToken,
    refreshToken,
    expectedGeneration = null,
    expectedServerSwitchGeneration = null
  } = {}) {
    if (this.teardownPromise) {
      await this.teardownPromise.catch(() => {});
    }
    if (
      (expectedGeneration !== null && expectedGeneration !== this.sessionGeneration) ||
      (expectedServerSwitchGeneration !== null &&
        expectedServerSwitchGeneration !== this.serverSwitchGeneration)
    ) {
      throw new Error("Login was cancelled because the server changed");
    }
    if (!accessToken || !refreshToken) {
      throw new Error("Login response did not include a valid session");
    }

    this.sessionGeneration += 1;
    this.refreshPromise = null;
    this.lastRefreshFailureKind = null;
    this.cachedEffectiveUserId = null;
    this.cachedEffectiveUserSourceUserId = null;
    if (this.sessionAbortController?.signal?.aborted) {
      this.sessionAbortController = createAbortController();
    }

    SessionStore.accessToken = accessToken;
    SessionStore.refreshToken = refreshToken;
    SessionStore.isAnonymousSession = false;
    this._mirrorSessionToBackup();

    this.setState(AuthState.AUTHENTICATED);
  }

  _mirrorSessionToBackup() {
    if (!SessionStore.isAnonymousSession && SessionStore.accessToken && SessionStore.refreshToken) {
      void SessionBackupStore.save({
        accessToken: SessionStore.accessToken,
        refreshToken: SessionStore.refreshToken,
        backendUrl: activeBackendUrl()
      });
    }
  }

  async _reconcileSessionFromBackup(expectedGeneration) {
    const backup = await SessionBackupStore.load();
    if (
      !backup ||
      expectedGeneration !== this.sessionGeneration ||
      SessionStore.isAnonymousSession
    ) {
      return false;
    }
    if (backup.backendUrl !== activeBackendUrl()) {
      return false;
    }
    if (!SessionStore.accessToken && !SessionStore.refreshToken) {
      SessionStore.accessToken = backup.accessToken;
      SessionStore.refreshToken = backup.refreshToken;
      SessionStore.isAnonymousSession = false;
      console.info("[AuthManager] Restored session tokens from IndexedDB backup");
      return true;
    }
    if (
      SessionStore.accessToken &&
      isBackupTokenStrictlyNewer(backup.accessToken, SessionStore.accessToken)
    ) {
      SessionStore.accessToken = backup.accessToken;
      SessionStore.refreshToken = backup.refreshToken;
      console.info("[AuthManager] Upgraded stale localStorage session from newer IndexedDB backup");
      return true;
    }
    return false;
  }

  getSessionSignal() {
    return this.sessionAbortController?.signal || null;
  }

  registerSessionTeardownListener(listener) {
    if (typeof listener !== "function") {
      return () => {};
    }
    this.sessionTeardownListeners.add(listener);
    return () => this.sessionTeardownListeners.delete(listener);
  }

  async notifySessionTeardown(options = {}) {
    const listeners = [...this.sessionTeardownListeners];
    if (!listeners.length) {
      return true;
    }
    const results = await Promise.allSettled(
      listeners.map((listener) => Promise.resolve().then(() => listener(options)))
    );
    results.forEach((result) => {
      if (result.status === "rejected") {
        console.warn("Session teardown listener failed", result.reason);
      }
    });
    return results.every((result) => result.status === "fulfilled" && result.value !== false);
  }

  // ------------------------------------
  // BOOTSTRAP (equivalente observeSessionStatus)
  // ------------------------------------
  async bootstrap() {
    if (this.teardownPromise) {
      await this.teardownPromise.catch(() => {});
    }

    const generation = this.sessionGeneration;
    if (!SessionStore.isAnonymousSession) {
      await this._reconcileSessionFromBackup(generation);
      if (generation !== this.sessionGeneration) {
        if (this.teardownPromise) {
          await this.teardownPromise.catch(() => {});
        }
        return;
      }
    }

    const token = SessionStore.accessToken;

    if (!token || SessionStore.isAnonymousSession) {
      if (generation === this.sessionGeneration && !this.teardownPromise) {
        this.setState(AuthState.SIGNED_OUT);
      }
      return;
    }

    // Nobody waits for the server to get in. A sign-in it no longer knows ends by itself while the app goes on.
    this.setState(AuthState.AUTHENTICATED);
    this._mirrorSessionToBackup();
    void this.refreshSessionIfNeeded();
  }

  getAuthState() {
    return this.state;
  }

  get isAuthenticated() {
    return this.state === AuthState.AUTHENTICATED;
  }

  // Calendar snapshots are stored per account and profile, like Android's
  // auth user id + profile id file scope.
  getUserId() {
    return decodeJwtClaims(SessionStore.accessToken)?.sub || "";
  }

  wasLastSessionRefreshTransientFailure() {
    return this.lastRefreshFailureKind === "transient";
  }

  isAccessTokenExpired(leewaySeconds = 30) {
    return isJwtExpired(SessionStore.accessToken, leewaySeconds);
  }

  // ------------------------------------
  // EMAIL LOGIN
  // ------------------------------------
  async signInWithEmail(email, password) {
    const generation = this.sessionGeneration;
    const serverSwitchGeneration = this.serverSwitchGeneration;
    const key = publishableKey();
    const res = await fetchSupabaseAuth("/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key
      },
      body: JSON.stringify({ email, password }),
      signal: this.getSessionSignal()
    });

    if (!res.ok) {
      throw new Error(await parseResponseError(res, "Login failed"));
    }

    const data = await res.json();
    await this.commitAuthenticatedSession({
      accessToken: data?.access_token,
      refreshToken: data?.refresh_token,
      expectedGeneration: generation,
      expectedServerSwitchGeneration: serverSwitchGeneration
    });
  }

  /** What is on the TV stays, for the same account to go on with; [clearTv] is the separate choice to empty it. */
  async signOut({ clearTv = false, byPerson = false } = {}) {
    if (byPerson) this.signedOutByPerson = true;
    return this._teardownAccountSession({ serverSwitch: false, verify: false, clearTv });
  }

  clearAnonymousSession() {
    if (!SessionStore.isAnonymousSession) {
      return false;
    }
    this.sessionGeneration += 1;
    if (this.sessionAbortController?.signal && !this.sessionAbortController.signal.aborted) {
      try {
        this.sessionAbortController.abort();
      } catch (_) {
        // Abort is best effort on older TV runtimes.
      }
    }
    try {
      SessionStore.clear();
    } catch (error) {
      console.warn("Anonymous session reset failed", error);
      return false;
    }
    this.cachedEffectiveUserId = null;
    this.cachedEffectiveUserSourceUserId = null;
    this.refreshPromise = null;
    this.lastRefreshFailureKind = null;
    this.sessionAbortController = createAbortController();
    return true;
  }

  async prepareForServerSwitch() {
    return this._teardownAccountSession({ serverSwitch: true, verify: true });
  }

  _teardownAccountSession({
    serverSwitch = false,
    verify = false,
    clearTv = false,
    forceClearAccountData = false
  } = {}) {
    if (this.teardownPromise) {
      const callerRequiresClear = clearTv || forceClearAccountData;
      const activeWillClear = Boolean(this.teardownWillClearAccountData);
      if (!serverSwitch && !verify && (!callerRequiresClear || activeWillClear)) {
        return this.teardownPromise;
      }
      const priorHadAccountSession = Boolean(this.teardownHadAccountSession);
      return this.teardownPromise
        .catch(() => {})
        .then(() =>
          this._teardownAccountSession({
            serverSwitch,
            verify,
            clearTv,
            forceClearAccountData:
              (serverSwitch && priorHadAccountSession) || callerRequiresClear
          })
        );
    }

    const hadAccountSession =
      !SessionStore.isAnonymousSession &&
      (this.state === AuthState.AUTHENTICATED ||
        Boolean(SessionStore.accessToken || SessionStore.refreshToken));
    const shouldClearAccountData =
      clearTv || (serverSwitch && hadAccountSession) || forceClearAccountData;
    const endsSession = !serverSwitch || shouldClearAccountData;
    this.sessionGeneration += 1;
    if (serverSwitch) {
      this.serverSwitchGeneration += 1;
    }
    const teardownGeneration = this.sessionGeneration;
    this.teardownHadAccountSession = hadAccountSession || forceClearAccountData;
    this.teardownWillClearAccountData = shouldClearAccountData;

    if (this.sessionAbortController?.signal && !this.sessionAbortController.signal.aborted) {
      try {
        this.sessionAbortController.abort();
      } catch (_) {
        // Abort is best effort on older TV runtimes.
      }
    }

    let sessionStorageCleared = true;
    try {
      SessionStore.clear();
    } catch (error) {
      sessionStorageCleared = false;
      console.warn("Session storage reset failed", error);
    }

    // Start clearing the IndexedDB mirror as soon as teardown begins so a
    // force-close while handlers drain cannot leave a restorable session.
    const sessionBackupClearPromise = endsSession
      ? SessionBackupStore.clear()
      : Promise.resolve(true);

    this.cachedEffectiveUserId = null;
    this.cachedEffectiveUserSourceUserId = null;
    this.refreshPromise = null;
    this.lastRefreshFailureKind = null;

    const teardownPromise = (async () => {
      const teardownListenersSucceeded = await this.notifySessionTeardown({
        serverSwitch,
        hadAccountSession
      });
      const teardownHandlersSucceeded = await notifySessionTeardownHandlers({
        serverSwitch,
        hadAccountSession,
        waitForInFlight: true
      });
      const sessionRequestsDrained = await waitForPendingSessionRequests();
      // Reset only after in-flight work drained: a request that fails during
      // teardown must not restore the previous account's cooldown.
      resetSyncBackoff();

      // Clear local account data after teardown listeners have drained in-flight
      // work, but before notifying AuthState.SIGNED_OUT subscribers so UI and
      // sync handlers observe the cleared state and bumped LocalStore revisions.
      let accountDataCleared = true;
      if (shouldClearAccountData) {
        try {
          clearAccountLocalData();
        } catch (error) {
          accountDataCleared = false;
          console.warn("Account-local data reset failed during session teardown", error);
        }
      }

      let sessionBackupCleared = true;
      if (endsSession && this.sessionGeneration === teardownGeneration) {
        try {
          sessionBackupCleared = (await sessionBackupClearPromise) !== false;
        } catch (error) {
          sessionBackupCleared = false;
          console.warn("Session backup reset failed during session teardown", error);
        }
      }

      // Restore a fresh AbortController once all prior-session requests have
      // drained, BEFORE emitting AuthState.SIGNED_OUT, so immediate subscribers
      // (such as navigating to the QR sign-in screen and starting QR auth)
      // never inherit the aborted controller from the previous session.
      if (this.sessionGeneration === teardownGeneration) {
        this.sessionAbortController = createAbortController();
      }

      // Notify the UI only after teardown listeners have captured and drained
      // their in-flight work. The app-level signed-out listener also calls
      // StartupSyncService.stop(), so changing state earlier would discard the
      // promises we need to await here.
      if (this.sessionGeneration === teardownGeneration && this.state !== AuthState.SIGNED_OUT) {
        this.setState(AuthState.SIGNED_OUT);
      }

      let pluginDataCleared = true;
      if (shouldClearAccountData && this.sessionGeneration === teardownGeneration) {
        try {
          pluginDataCleared = (await PluginCodeStore.clearAll()) !== false;
        } catch (error) {
          pluginDataCleared = false;
          console.warn("Plugin code reset failed during session teardown", error);
        }
      }

      let homeCatalogDataCleared = true;
      if (shouldClearAccountData && this.sessionGeneration === teardownGeneration) {
        try {
          homeCatalogDataCleared = (await HomeCatalogSnapshotStore.clearAll()) !== false;
        } catch (error) {
          homeCatalogDataCleared = false;
          console.warn("Home catalog cache reset failed during session teardown", error);
        }
      }

      let collectionsDataCleared = true;
      if (shouldClearAccountData && this.sessionGeneration === teardownGeneration) {
        try {
          collectionsDataCleared = (await CollectionsStore.clearAll()) !== false;
        } catch (error) {
          collectionsDataCleared = false;
          console.warn("Collections reset failed during session teardown", error);
        }
      }

      if (!verify) {
        return true;
      }
      let accountDataVerified = true;
      if (shouldClearAccountData) {
        try {
          accountDataVerified = !hasAccountLocalData();
        } catch (error) {
          accountDataVerified = false;
          console.warn("Unable to verify account-local cleanup", error);
        }
      }
      return Boolean(
        sessionStorageCleared &&
        teardownListenersSucceeded &&
        teardownHandlersSucceeded &&
        sessionRequestsDrained &&
        accountDataCleared &&
        sessionBackupCleared &&
        pluginDataCleared &&
        homeCatalogDataCleared &&
        collectionsDataCleared &&
        accountDataVerified &&
        !SessionStore.accessToken &&
        !SessionStore.refreshToken &&
        (!shouldClearAccountData || !SessionStore.isAnonymousSession)
      );
    })().finally(() => {
      if (this.teardownPromise === teardownPromise) {
        this.teardownPromise = null;
        this.teardownHadAccountSession = false;
        this.teardownWillClearAccountData = false;
      }
    });

    this.teardownPromise = teardownPromise;
    return teardownPromise;
  }

  async refreshSessionIfNeeded({ force = false } = {}) {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    const accessToken = SessionStore.accessToken;
    const refreshToken = SessionStore.refreshToken;
    if (!refreshToken) {
      this.lastRefreshFailureKind = null;
      return Boolean(accessToken) && !isJwtExpired(accessToken, 0);
    }

    if (!force && accessToken && !isJwtExpired(accessToken)) {
      return true;
    }

    const currentPromise = (async () => {
      const generation = this.sessionGeneration;
      try {
        const key = publishableKey();
        const res = await fetchSupabaseAuth("/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: key
          },
          body: JSON.stringify({ refresh_token: refreshToken }),
          signal: this.getSessionSignal()
        });
        if (!res.ok) {
          const responseBody = await res.text().catch(() => "");
          if (generation !== this.sessionGeneration) {
            return false;
          }
          if (isInvalidRefreshResponse(res.status, responseBody)) {
            this.lastRefreshFailureKind = "invalid";
            // Fire-and-forget teardown: callers inside tracked session requests
            // (SupabaseApi -> httpRequest) await refreshSessionIfNeeded(), so
            // awaiting signOut() here would self-deadlock on waitForPendingSessionRequests().
            void this.signOut();
            return false;
          }

          this.lastRefreshFailureKind = "transient";
          return Boolean(accessToken);
        }
        const data = await res.json();
        if (generation !== this.sessionGeneration) {
          return false;
        }
        if (!data?.access_token) {
          this.lastRefreshFailureKind = "transient";
          return Boolean(accessToken);
        }
        SessionStore.accessToken = data.access_token;
        if (data.refresh_token) {
          SessionStore.refreshToken = data.refresh_token;
        }
        this._mirrorSessionToBackup();
        this.lastRefreshFailureKind = null;
        return true;
      } catch (error) {
        console.warn("Session refresh failed", error);
        if (generation !== this.sessionGeneration) {
          return false;
        }
        if (accessToken) {
          this.lastRefreshFailureKind = "transient";
          return true;
        }
        this.lastRefreshFailureKind = "failed";
        return false;
      } finally {
        if (this.refreshPromise === currentPromise) {
          this.refreshPromise = null;
        }
      }
    })();

    this.refreshPromise = currentPromise;
    return currentPromise;
  }

  // ------------------------------------
  // EFFECTIVE USER ID (PORTING CACHE LOGIC)
  // ------------------------------------

  async getEffectiveUserId() {
    if (this.cachedEffectiveUserId) return this.cachedEffectiveUserId;
    const generation = this.sessionGeneration;

    if (!SessionStore.accessToken) {
      const refreshed = await this.refreshSessionIfNeeded();
      if (generation !== this.sessionGeneration || !refreshed || !SessionStore.accessToken) {
        if (
          generation === this.sessionGeneration &&
          !this.wasLastSessionRefreshTransientFailure() &&
          this.state !== AuthState.SIGNED_OUT &&
          (SessionStore.accessToken || SessionStore.refreshToken)
        ) {
          void this.signOut();
        }
        throw new Error("Missing valid session token");
      }
    }

    const key = publishableKey();
    const sentAccessToken = SessionStore.accessToken || null;
    const authHeaders = {
      "Content-Type": "application/json",
      apikey: key,
      Authorization: `Bearer ${sentAccessToken || key}`
    };

    let res = await fetchSupabaseAuth("/rest/v1/rpc/get_sync_owner", {
      method: "POST",
      headers: authHeaders,
      signal: this.getSessionSignal()
    });

    let refreshFailedTransiently = false;
    let retrySentAccessToken = sentAccessToken;
    if (res.status === 401 && generation === this.sessionGeneration) {
      const alreadyRotated =
        Boolean(sentAccessToken) &&
        Boolean(SessionStore.accessToken) &&
        SessionStore.accessToken !== sentAccessToken;
      let refreshed = alreadyRotated;
      if (!alreadyRotated) {
        refreshed = await this.refreshSessionIfNeeded({ force: true });
        refreshFailedTransiently = this.wasLastSessionRefreshTransientFailure();
      }
      if (
        generation === this.sessionGeneration &&
        refreshed &&
        SessionStore.accessToken &&
        !refreshFailedTransiently
      ) {
        retrySentAccessToken = SessionStore.accessToken;
        res = await fetchSupabaseAuth("/rest/v1/rpc/get_sync_owner", {
          method: "POST",
          headers: {
            ...authHeaders,
            Authorization: `Bearer ${retrySentAccessToken}`
          },
          signal: this.getSessionSignal()
        });
      }
    }

    if (generation !== this.sessionGeneration) {
      throw new Error("Session changed while resolving sync owner");
    }

    if (!res.ok) {
      const errorText = await res.text().catch(() => "");
      const rotatedDuringRetry =
        Boolean(retrySentAccessToken) &&
        Boolean(SessionStore.accessToken) &&
        SessionStore.accessToken !== retrySentAccessToken;
      if (
        res.status === 401 &&
        generation === this.sessionGeneration &&
        !rotatedDuringRetry &&
        !refreshFailedTransiently &&
        !this.wasLastSessionRefreshTransientFailure() &&
        this.state !== AuthState.SIGNED_OUT
      ) {
        void this.signOut();
      }
      throw new Error(errorText);
    }

    const data = await res.json();
    if (generation !== this.sessionGeneration) {
      throw new Error("Session changed while resolving sync owner");
    }
    const id = data;

    this.cachedEffectiveUserId = id;
    return id;
  }
}

export const AuthManager = new AuthManagerClass();
