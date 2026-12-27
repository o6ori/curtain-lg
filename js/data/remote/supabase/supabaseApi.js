import { httpRequest } from "../../../core/network/httpClient.js";
import { AccountKeys, refusedAccountCall, withoutOwnThings } from "../../../core/account/accountRules.js";
import { recordSyncFailure } from "../../../core/sync/syncBackoffPolicy.js";
import { trackSessionRequest } from "../../../core/auth/sessionLifecycle.js";
import { ServerConfigurationStore } from "../../local/serverConfigurationStore.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";

function trackSyncRequest(request, profileId = null) {
  const version = ProfileManager.getProfileDataVersion(profileId);
  return trackSessionRequest(
    Promise.resolve(request).then((response) => {
      // A response for a deleted slot must not recreate its data after cleanup.
      if (profileId != null && version !== ProfileManager.getProfileDataVersion(profileId)) {
        throw Object.assign(new Error("Profile data removed during sync"), { name: "AbortError" });
      }
      return response;
    })
  ).catch((error) => {
    recordSyncFailure(error);
    throw error;
  });
}

function buildHeaders(extra = {}, useSession = true) {
  const { publishableKey } = ServerConfigurationStore.getActive();
  const headers = {
    apikey: publishableKey,
    ...extra
  };
  if (!useSession && headers.Authorization == null) {
    headers.Authorization = `Bearer ${publishableKey}`;
  }
  return headers;
}

/** Every call goes through here, so nothing but what an account may carry is ever sent. */
function request(path, options, profileId = null) {
  const refused = refusedAccountCall(path);
  if (refused) return Promise.reject(refused);
  return trackSyncRequest(
    httpRequest(`${ServerConfigurationStore.getActive().backendUrl}${path}`, options),
    profileId
  );
}

export const SupabaseApi = {
  rpc(functionName, body = {}, useSession = true, requestOptions = {}) {
    const sent = AccountKeys.synced || !functionName.startsWith("sync_push_") ? body : withoutOwnThings(body);
    return request(
      `/rest/v1/rpc/${functionName}`,
      {
        ...requestOptions,
        method: "POST",
        headers: buildHeaders({ "Content-Type": "application/json" }, useSession),
        includeSessionAuth: useSession,
        body: JSON.stringify(sent)
      },
      body.p_profile_id
    );
  },

  select(table, query = "", useSession = true) {
    return request(
      `/rest/v1/${table}${query ? `?${query}` : ""}`,
      {
        method: "GET",
        headers: buildHeaders({}, useSession),
        includeSessionAuth: useSession
      },
      /(?:^|&)profile_id=eq\.(\d+)(?:&|$)/.exec(query)?.[1]
    );
  },

  upsert(table, rows, onConflict = null, useSession = true) {
    const query = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
    return request(`/rest/v1/${table}${query}`, {
      method: "POST",
      headers: buildHeaders(
        {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=representation"
        },
        useSession
      ),
      includeSessionAuth: useSession,
      body: JSON.stringify(rows)
    });
  },

  delete(table, query, useSession = true) {
    return request(`/rest/v1/${table}?${query}`, {
      method: "DELETE",
      headers: buildHeaders({ Prefer: "return=representation" }, useSession),
      includeSessionAuth: useSession
    });
  },

  downloadStorageObject(bucket, storagePath, useSession = true) {
    const normalizedBucket = encodeURIComponent(String(bucket || "").trim());
    const normalizedPath = String(storagePath || "")
      .trim()
      .replace(/^\/+/, "")
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    if (!normalizedBucket || !normalizedPath) {
      return Promise.resolve(null);
    }
    return request(`/storage/v1/object/authenticated/${normalizedBucket}/${normalizedPath}`, {
      method: "GET",
      headers: buildHeaders({}, useSession),
      includeSessionAuth: useSession,
      responseType: "blob"
    });
  }
};
