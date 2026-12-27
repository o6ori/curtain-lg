import test from "node:test";
import assert from "node:assert/strict";

const kept = new Map();
globalThis.localStorage = {
  getItem: (key) => (kept.has(key) ? kept.get(key) : null),
  setItem: (key, value) => kept.set(key, String(value)),
  removeItem: (key) => kept.delete(key)
};
const { ThemeStore } = await import("./themeStore.js");

test("a new TV starts with rose, like the Fire TV app", () => {
  kept.clear();
  assert.equal(ThemeStore.get().themeName, "ROSE");
  assert.equal(ThemeStore.get().accentColor, "#d81b60");
});

test("the white written down before becomes rose once, a white chosen later stays", () => {
  kept.set("themeSettings", JSON.stringify({ themeName: "WHITE", accentColor: "#f5f5f5", fontFamily: "FIGTREE" }));
  assert.equal(ThemeStore.get().themeName, "ROSE");
  ThemeStore.set({ themeName: "WHITE", accentColor: "#f5f5f5" }, { silentSync: true });
  assert.equal(ThemeStore.get().themeName, "WHITE");
});

test("another colour chosen before stays", () => {
  kept.set("themeSettings", JSON.stringify({ themeName: "OCEAN", accentColor: "#1e88e5" }));
  assert.equal(ThemeStore.get().themeName, "OCEAN");
});
