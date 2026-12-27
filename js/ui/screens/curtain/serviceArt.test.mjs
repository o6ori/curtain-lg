import assert from "node:assert/strict";
import test from "node:test";
import { readServiceArt } from "./serviceArt.js";
import { cssPicture, posterAddress, wideAddress } from "./pictures.js";

test("a service's card says its colour, name and scene", () => {
  const colour = 0xffe50914 | 0;
  assert.deepEqual(readServiceArt(`nuvio-service-art://card/${colour}/Prime+Video/https%3A%2F%2Fimage.tmdb.org%2Fa.jpg`), {
    card: true, colour: [0xe5, 0x09, 0x14], name: "Prime Video", scene: "https://image.tmdb.org/a.jpg"
  });
  assert.equal(readServiceArt(`nuvio-service-art://wide/${colour}/-/file%3A%2F%2Fx`).scene, "");
});

test("TMDB's pictures are asked for in the size they are drawn in", () => {
  assert.equal(posterAddress("https://image.tmdb.org/t/p/original/a.jpg"), "https://image.tmdb.org/t/p/w342/a.jpg");
  assert.equal(wideAddress("https://image.tmdb.org/t/p/w500/a.jpg"), "https://image.tmdb.org/t/p/w1280/a.jpg");
  assert.equal(posterAddress("https://other.example/w500/a.jpg"), "https://other.example/w500/a.jpg");
  assert.equal(cssPicture('https://a.example/"b"'), 'url("https://a.example/%22b%22")');
  assert.equal(cssPicture("nuvio-service-art://card/1/A"), "");
});
