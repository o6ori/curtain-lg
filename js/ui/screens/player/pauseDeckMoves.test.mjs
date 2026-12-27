import assert from "node:assert/strict";
import test from "node:test";
import { pauseEpisode, pauseLanding, pauseRows, pauseStep } from "./pauseDeckMoves.js";

const walk = (rows, from, ways, skip) => ways.split(" ").reduce((at, way) => pauseStep(rows, at, way, skip), from);
const all = pauseRows({ next: true, rates: true, choices: ["audioTrack", "source"] });

test("the remote reaches the bar, the choices, the thumbs and the ways out", () => {
  assert.equal(walk(all, "play", "right"), "bar");
  assert.equal(walk(all, "play", "right down"), "choice:audioTrack");
  assert.equal(walk(all, "play", "down right right"), "choice:source");
  assert.equal(walk(all, "play", "down right up"), "play");
  assert.equal(walk(all, "play", "up"), "thumb:NOT_FOR_ME");
  assert.equal(walk(all, "bar", "up right right right"), "thumb:LOVE");
  assert.equal(walk(all, "play", "up up"), "restart");
  assert.equal(walk(all, "play", "up up left left"), "back");
  assert.equal(walk(all, "play", "up up right down"), "thumb:NOT_FOR_ME");
  assert.equal(walk(all, "thumb:LOVE", "down"), "play");
});

test("on the timeline, left and right belong to the film", () => {
  assert.equal(walk(all, "bar", "left"), "bar");
  assert.equal(walk(all, "bar", "right"), "bar");
});

test("the Skip button stands between the timeline and the ways out", () => {
  const rows = pauseRows({ choices: ["source"] });
  assert.equal(walk(rows, "play", "up", true), "skip");
  assert.equal(walk(rows, "play", "up up", true), "restart");
  assert.equal(walk(rows, "play", "up down", true), "bar");
});

test("without thumbs, Up leads straight to the ways out, and without choices Down stays", () => {
  const rows = pauseRows();
  assert.equal(walk(rows, "play", "up"), "restart");
  assert.equal(walk(rows, "play", "up right"), "restart");
  assert.equal(walk(rows, "restart", "down"), "play");
  assert.equal(walk(rows, "play", "down"), "play");
});

test("what went away hands the remote to Play", () => {
  assert.equal(pauseLanding(all, "choice:source"), "choice:source");
  assert.equal(pauseLanding(pauseRows(), "choice:source"), "play");
  assert.equal(pauseLanding(pauseRows(), "next"), "play");
});

test("the line at the top right", () => {
  const t = (key, values) => `${key} ${values.join(" ")}`;
  assert.equal(pauseEpisode({ season: 3, episode: 9, title: "Fire Pink", year: "2020" }, t), "pause_screen_episode 3 9 Fire Pink");
  assert.equal(pauseEpisode({ season: 0, episode: 2, title: "" }, t), "season_episode_format 0 2");
  assert.equal(pauseEpisode({ season: null, episode: null, year: "2012" }, t), "2012");
});
