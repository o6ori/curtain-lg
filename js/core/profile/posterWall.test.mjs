import assert from "node:assert/strict";
import test from "node:test";
import { wallOf } from "./posterWall.js";

const row = (...posters) => ({ items: posters.map((poster) => ({ poster })) });

test("the wall mixes the rows, takes each poster once and only pictures from the network", () => {
  const rows = [row("https://a/1", "https://a/2"), row("https://image.tmdb.org/t/p/w500/x.jpg", "https://a/1", ""), row("art:service")];
  assert.deepEqual(wallOf(rows), ["https://a/1", "https://image.tmdb.org/t/p/w185/x.jpg", "https://a/2"]);
  assert.equal(wallOf([row(...Array.from({ length: 40 }, (_, at) => `https://a/${at}`))]).length, 24);
  assert.deepEqual(wallOf([]), []);
});
