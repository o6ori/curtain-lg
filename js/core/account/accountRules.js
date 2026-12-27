/**
 * What an account may carry between TVs, the same rules as the Fire TV app's AccountRules.kt. Service keys and source
 * links stay on each TV. The server removes them too; these rules make sure they are not even sent, and that a TV does
 * not lose its own when the account's copy arrives.
 */
import { AppScope } from "../appScope.js";

/** Whether keys and links travel with the account. They don't; the code that would do it is kept tested. */
export const AccountKeys = { synced: AppScope.ACCOUNT_KEYS };
/** Pictures and memberships from the account server of the app this one was built from. Curtain has none. */
export const AccountExtras = { on: AppScope.ACCOUNT_EXTRAS };

const CALL = "/rest/v1/rpc/";
const CALLS = new Set([
  "start_tv_login_session",
  "poll_tv_login_session",
  "get_sync_owner",
  "get_sync_overview",
  "register_current_device",
  "sync_push_profiles",
  "sync_pull_profiles",
  "sync_delete_profile_data",
  "sync_copy_profile_setup",
  "sync_push_profile_settings_blob",
  "sync_pull_profile_settings_blob",
  "sync_push_home_catalog_settings",
  "sync_pull_home_catalog_settings",
  "sync_push_collections",
  "sync_pull_collections",
  "sync_push_watch_progress",
  "sync_pull_watch_progress",
  "sync_delete_watch_progress",
  "sync_get_watch_progress_delta_cursor",
  "sync_pull_watch_progress_delta",
  "sync_push_watched_items",
  "sync_pull_watched_items",
  "sync_delete_watched_items",
  "sync_get_watched_items_delta_cursor",
  "sync_pull_watched_items_delta",
  "sync_push_library_items",
  "sync_pull_library",
  "sync_delete_library_items",
  "sync_get_library_delta_cursor",
  "sync_pull_library_delta"
]);

/** Only signing in and the calls listed here reach the server, whatever part of the app asks. */
export function allowsAccountCall(path) {
  const value = String(path || "").split("?")[0];
  if (value.includes("..")) return false;
  if (value.startsWith("/auth/v1/") || value === "/functions/v1/tv-logins-exchange") return true;
  return value.startsWith(CALL) && CALLS.has(value.slice(CALL.length));
}

/** Null for a call that may go out, otherwise the error to fail with. It is no sign of a server in trouble. */
export function refusedAccountCall(path) {
  if (AccountKeys.synced || allowsAccountCall(path)) return null;
  return Object.assign(new Error(`Not part of a Curtain account: ${String(path).split("?")[0]}`), {
    name: "AccountRefusal",
    status: 404
  });
}

const SECRET_NAME =
  /(api_?key|token|secret|passw|credential|cookie|authorization|client_?id|manifest|base_?url|(^|_)pin(_|$))/i;
const LINK_INSIDE = /(^data:|[a-z][a-z0-9+.-]*:(\/\/|\\\/\\\/|%2f%2f)|magnet:|%3a%2f%2f)/i;
const PICTURE_ADDRESS =
  /^https:\/\/(image\.tmdb\.org|images\.metahub\.space|live\.metahub\.space|episodes\.metahub\.space|m\.media-amazon\.com|artworks\.thetvdb\.com|media\.kitsu\.(io|app)|walter\.trakt\.tv|media\.trakt\.tv)\/[^?#@]*$/i;

/**
 * The same as the server's own rule, except that pictures from the well-known picture hosts are no links, and that a
 * picture kept as data (somebody's own photo) stays here like one.
 */
export function isLink(value) {
  const text = String(value ?? "");
  return LINK_INSIDE.test(text) && !(text.length <= 500 && PICTURE_ADDRESS.test(text));
}

export function staysOnTvByName(name) {
  return SECRET_NAME.test(String(name)) || isLink(name);
}

/** A setting that is named like a key, or that holds a link at any depth, belongs to this TV alone. */
export function staysOnTv(name, value) {
  if (staysOnTvByName(name)) return true;
  if (typeof value === "string") return isLink(value);
  if (Array.isArray(value)) return value.some((entry) => staysOnTv("", entry));
  if (value && typeof value === "object") {
    return Object.keys(value).some((key) => staysOnTv(key, value[key]));
  }
  return false;
}

const sameName = (left, right) =>
  String(left?.name || "").trim().toLowerCase() === String(right?.name || "").trim().toLowerCase();

/**
 * Where a profile gets its sources, and a picture behind a link, are known to this TV only. A profile that arrives
 * from the account has no sources here yet, so it uses the main profile's.
 */
export function keepOwnSourceChoices(remote, local) {
  const mine = new Map(local.map((profile) => [String(profile.id), profile]));
  return remote.map((profile) => {
    const own = mine.get(String(profile.id));
    const uses = (key) =>
      typeof own?.[key] === "boolean" ? own[key] : own ? false : String(profile.id) !== "1";
    const picture = (url, id) =>
      own && isLink(own[url] || "") && !profile[url] && !profile[id] ? own[url] : profile[url];
    return {
      ...profile,
      usesPrimaryAddons: uses("usesPrimaryAddons"),
      usesPrimaryPlugins: uses("usesPrimaryPlugins"),
      avatarUrl: picture("avatarUrl", "avatarId"),
      profileBackgroundUrl: picture("profileBackgroundUrl", "profileBackgroundId")
    };
  });
}

/**
 * The first time a TV meets an account: its own profiles are added, and two people's histories are never mixed.
 * `replaced` are profiles of this TV whose place belongs to somebody else in the account.
 */
export function joinProfiles(local, remote) {
  if (!remote.length) return { profiles: local, addsToAccount: true, replaced: [] };
  const places = new Map(remote.map((profile) => [String(profile.id), profile]));
  const added = local.filter((profile) => !places.has(String(profile.id)));
  const replaced = local.filter((mine) => {
    const other = places.get(String(mine.id));
    return String(mine.id) !== "1" && other && !sameName(other, mine);
  });
  const kept = local.filter((mine) => !replaced.includes(mine));
  return {
    profiles: keepOwnSourceChoices(remote, kept)
      .concat(added)
      .sort((left, right) => Number(left.id) - Number(right.id)),
    addsToAccount: added.length > 0,
    replaced
  };
}

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
/** A setting is wrapped as { type, value }: one whose value is a link goes as a whole. */
const wrapsLink = (value) => isObject(value) && typeof value.value === "string" && isLink(value.value);

/** The same without links and without anything named like a key, as the server cleans it (private.cleaned). */
export function withoutOwnThings(value) {
  if (Array.isArray(value)) {
    return value.filter((entry) => typeof entry !== "string" || !isLink(entry)).map(withoutOwnThings);
  }
  if (!isObject(value)) return value;
  const kept = {};
  for (const key of Object.keys(value)) {
    const entry = value[key];
    if (staysOnTvByName(key) || wrapsLink(entry) || (typeof entry === "string" && isLink(entry))) continue;
    kept[key] = withoutOwnThings(entry);
  }
  return kept;
}

const sameThing = (entry) =>
  isObject(entry) ? String(entry.id || [entry.addonId, entry.type, entry.catalogId].join("|")) : null;

/** What came from the account, with the keys and links this TV already had in the same places. */
export function withOwnThings(remote, local) {
  if (Array.isArray(remote) && Array.isArray(local)) {
    const mine = new Map(local.filter(isObject).map((entry) => [sameThing(entry), entry]));
    return remote.map((entry) => (mine.has(sameThing(entry)) ? withOwnThings(entry, mine.get(sameThing(entry))) : entry));
  }
  if (!isObject(remote) || !isObject(local)) return remote;
  const joined = { ...remote };
  for (const key of Object.keys(local)) {
    if (joined[key] == null && local[key] != null && (staysOnTvByName(key) || (typeof local[key] === "string" && isLink(local[key])))) {
      joined[key] = local[key];
    } else if (joined[key] && typeof joined[key] === "object") joined[key] = withOwnThings(joined[key], local[key]);
  }
  return joined;
}
