import assert from "node:assert/strict";
import test from "node:test";
import {
  ROOT_SIDEBAR_ITEMS,
  sidebarItems
} from "./sidebarNavigationHelpers-01-root-sidebar-items.js";

test("calendar sits between Library and Settings", () => {
  assert.deepEqual(
    ROOT_SIDEBAR_ITEMS.map((item) => item.action),
    ["gotoHome", "gotoSearch", "gotoLibrary", "gotoCalendar", "gotoSettings"]
  );
});

test("Curtain has neither a calendar nor a library, whatever the layout says", () => {
  assert.deepEqual(
    sidebarItems({ hideCalendar: false }).map((item) => item.action),
    ["gotoHome", "gotoSearch", "gotoSettings"]
  );
});

test("discover sits between Home and Search when enabled", () => {
  assert.deepEqual(
    sidebarItems({ discoverLocation: "in_sidebar" }).map((item) => item.action),
    ["gotoHome", "gotoDiscover", "gotoSearch", "gotoSettings"]
  );
});
