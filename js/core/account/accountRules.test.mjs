import assert from "node:assert/strict";
import test from "node:test";
import {
  allowsAccountCall,
  isLink,
  joinProfiles,
  keepOwnSourceChoices,
  refusedAccountCall,
  staysOnTv,
  withOwnThings,
  withoutOwnThings
} from "./accountRules.js";

const profile = (id, name, usesPrimaryAddons = false) => ({
  id: String(id),
  name,
  avatarColorHex: "#111111",
  usesPrimaryAddons
});

test("calls that would carry keys or source links are refused", () => {
  for (const call of [
    "sync_push_addons",
    "sync_push_plugins",
    "sync_push_provider_credentials",
    "sync_seed_provider_credentials",
    "sync_push_media_servers",
    "set_profile_pin",
    "verify_profile_pin",
    "something_new"
  ]) {
    assert.equal(allowsAccountCall(`/rest/v1/rpc/${call}`), false, call);
  }
  assert.equal(allowsAccountCall("/rest/v1/addons"), false);
  assert.equal(allowsAccountCall("/rest/v1/plugins"), false);
  assert.equal(allowsAccountCall("/storage/v1/object/x"), false);
  assert.equal(allowsAccountCall("/rest/v1/rpc/sync_push_profiles/../sync_push_addons"), false);
  assert.equal(refusedAccountCall("/rest/v1/addons?user_id=eq.1").name, "AccountRefusal");
});

test("signing in and what an account shares go through", () => {
  for (const path of [
    "/auth/v1/token?grant_type=refresh_token",
    "/auth/v1/user",
    "/auth/v1/logout",
    "/functions/v1/tv-logins-exchange",
    "/rest/v1/rpc/start_tv_login_session",
    "/rest/v1/rpc/poll_tv_login_session",
    "/rest/v1/rpc/sync_push_profiles",
    "/rest/v1/rpc/sync_pull_watch_progress_delta",
    "/rest/v1/rpc/sync_push_library_items"
  ]) {
    assert.equal(allowsAccountCall(path), true, path);
    assert.equal(refusedAccountCall(path), null);
  }
});

test("settings named like a key or holding a link stay on the TV", () => {
  for (const name of [
    "torbox_api_key",
    "accessToken",
    "client_id",
    "profile_pin",
    "manifest_url",
    "base_url"
  ]) {
    assert.equal(staysOnTv(name, "x"), true, name);
  }
  assert.equal(staysOnTv("epg", "https://example.org/list?u=me"), true);
  assert.equal(staysOnTv("rules", String.raw`[{"u":"https:\/\/example.org\/a"}]`), true);
  assert.equal(staysOnTv("sources", ["one", "magnet:?xt=urn"]), true);
  assert.equal(staysOnTv("nested", { a: [{ apiKey: "x" }] }), true);
  assert.equal(staysOnTv("https://example.org/a", true), true);
  assert.equal(staysOnTv("card_style", "WIDE"), false);
  assert.equal(staysOnTv("spinning_logo", true), false);
  assert.equal(staysOnTv("wallpaper", "https://image.tmdb.org/t/p/original/a.jpg"), false);
});

test("a TV's own profiles are added to the account it joins", () => {
  const joined = joinProfiles(
    [profile(1, "Profile 1"), profile(2, "Anna"), profile(3, "Kids", true)],
    [profile(1, "Sam"), profile(2, "anna ")]
  );
  assert.deepEqual(joined.profiles.map((entry) => entry.name), ["Sam", "anna ", "Kids"]);
  assert.equal(joined.addsToAccount, true);
  assert.deepEqual(joined.replaced, []);
  assert.equal(joined.profiles[2].usesPrimaryAddons, true);
});

test("an empty account takes the TV's profiles", () => {
  const local = [profile(1, "Sam"), profile(2, "Anna")];
  const joined = joinProfiles(local, []);
  assert.deepEqual(joined.profiles, local);
  assert.equal(joined.addsToAccount, true);
});

test("two people in the same place are never mixed", () => {
  const joined = joinProfiles(
    [profile(1, "Sam"), { ...profile(2, "Anna"), avatarUrl: "https://example.org/anna.png" }],
    [profile(1, "Sam"), profile(2, "Ben")]
  );
  assert.deepEqual(joined.profiles.map((entry) => entry.name), ["Sam", "Ben"]);
  assert.deepEqual(joined.replaced.map((entry) => entry.name), ["Anna"]);
  assert.equal(joined.addsToAccount, false);
  assert.equal(joined.profiles[1].avatarUrl, undefined);
  assert.equal(joined.profiles[1].usesPrimaryAddons, true);
});

test("where a profile gets its sources is this TV's own choice", () => {
  const kept = keepOwnSourceChoices(
    [profile(1, "Sam"), profile(2, "Anna"), profile(3, "New")],
    [profile(1, "Sam"), profile(2, "Anna", true)]
  );
  assert.deepEqual(kept.map((entry) => entry.usesPrimaryAddons), [false, true, true]);
});

test("what is sent has no links and nothing named like a key, at any depth", () => {
  const sent = withoutOwnThings({
    p_settings_json: {
      features: {
        debrid_settings: { all_debrid_api_key: { type: "string", value: "k" }, enabled: { type: "bool", value: true } },
        player_settings: { font: { type: "string", value: "https://fonts.example/f.ttf" }, size: { type: "int", value: 4 } }
      }
    },
    order: ["one", "https://sources.example/x", "two"],
    poster: "https://image.tmdb.org/t/p/w342/p.jpg",
    title: "A film",
    nothing: null
  });
  assert.deepEqual(sent, {
    p_settings_json: { features: { debrid_settings: { enabled: { type: "bool", value: true } }, player_settings: { size: { type: "int", value: 4 } } } },
    order: ["one", "two"],
    poster: "https://image.tmdb.org/t/p/w342/p.jpg",
    title: "A film",
    nothing: null
  });
});

test("what arrives keeps the links and keys this TV had in the same places, and nothing else of its own", () => {
  const joined = withOwnThings(
    [{ id: "b", title: "New name" }, { id: "a", title: "Mine", folders: [{ id: "f" }] }],
    [
      { id: "a", title: "Old", folders: [{ id: "f", coverImageUrl: "https://pictures.example/a.png" }] },
      { id: "b", title: "Old name", apiKey: "k", note: "gone in the account" },
      { id: "c", apiKey: "not in the account any more" }
    ]
  );
  assert.deepEqual(joined, [
    { id: "b", title: "New name", apiKey: "k" },
    { id: "a", title: "Mine", folders: [{ id: "f", coverImageUrl: "https://pictures.example/a.png" }] }
  ]);
  assert.deepEqual(withOwnThings({ a: 1 }, null), { a: 1 });
  assert.equal(withOwnThings(null, { a: 1 }), null);
});

test("somebody's own photo stays on the TV and comes back to its profile", () => {
  assert.equal(isLink("data:image/jpeg;base64,/9j/4AAQ"), true);
  assert.equal(isLink("https://image.tmdb.org/t/p/w500/a.jpg"), false);
});
