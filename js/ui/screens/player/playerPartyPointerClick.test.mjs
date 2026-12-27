import assert from "node:assert/strict";
import test from "node:test";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const { createPlayerScreenMethods70 } = await import("./playerScreenMethods-70-on-pointer-activate.js");
const { createPlayerPartyMethods } = await import("./playerParty.js");

test("a click on a party panel row runs its action once, only while the panel is open", async () => {
  const pressed = [];
  const row = { closest: () => null };
  const screen = {
    ...createPlayerScreenMethods70(),
    ...createPlayerPartyMethods(),
    partyPanelVisible: true,
    partyPage: { onPointerSurfaceActivate: (target) => Boolean(pressed.push(target)) },
    isExternalFrameMode: () => false,
    isPostPlayVisible: () => false,
    isStartupErrorVisible: () => false,
    syncPointerFocus() {}
  };

  assert.equal(await screen.onPointerActivate(row, {}), true);
  assert.deepEqual(pressed, [row]);

  screen.partyPanelVisible = false;
  assert.equal(await screen.onPointerActivate(row, {}), false);
  assert.equal(pressed.length, 1);
});
