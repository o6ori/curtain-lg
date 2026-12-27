import assert from "node:assert/strict";
import test from "node:test";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };

const { Router } = await import("../../navigation/routerState.js");
const { gameParams, TwoGamesMethods } = await import("./playerTwoGames.js");

const game = (title) => ({ title, links: [{ url: `https://tv.example/${title}`, name: title, headers: {} }] });
const press = (screen, keyCode, more = {}) => screen.swapGames({ keyCode, ...more });

test("OK goes to the other game and back, and only the buttons somebody asked for take the keys", () => {
  const opened = [];
  Router.navigate = (route, params, options) => opened.push([route, params, options]);
  const screen = {
    ...TwoGamesMethods,
    params: gameParams(game("one"), { other: game("two") }),
    controlsVisible: true,
    setControlsVisible(on) {
      this.controlsVisible = on;
    }
  };
  assert.equal(press(screen, 13), true);
  const [[route, params, options]] = opened;
  assert.equal(route, "player");
  assert.deepEqual([params.itemTitle, params.otherGame.title, params.streamUrl], ["two", "one", "https://tv.example/two"]);
  assert.equal(options.replaceHistory, true);
  assert.equal(press(screen, 13, { repeat: true }), true);
  assert.equal(opened.length, 1, "a held key swaps once");

  assert.equal(press(screen, 38), true);
  assert.equal(press(screen, 13), false, "now OK is for the buttons");
  screen.controlsVisible = false;
  assert.equal(press(screen, 37), true);
  assert.equal(opened.length, 2);
});

test("with one game every key is the player's own", () => {
  assert.equal(press({ ...TwoGamesMethods, params: gameParams(game("one")) }, 13), false);
});
