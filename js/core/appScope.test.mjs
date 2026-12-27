import assert from "node:assert/strict";
import test from "node:test";

const stored = JSON.stringify({ p2pEnabled: true });
globalThis.localStorage = {
  getItem: (key) => (key.includes("torrentSettings") ? stored : null),
  setItem() {},
  removeItem() {}
};

const { AppScope } = await import("./appScope.js");
const { TorrentSettingsStore } = await import("../data/local/torrentSettingsStore.js");

test("only the account and the watch party are on", () => {
  assert.deepEqual(
    Object.keys(AppScope).filter((name) => AppScope[name]),
    ["CLOUD_ACCOUNT", "WATCH_PARTY"]
  );
});

test("torrenting on the TV stays off, even with an older setting that says on", () => {
  assert.equal(TorrentSettingsStore.get().p2pEnabled, false);
});
