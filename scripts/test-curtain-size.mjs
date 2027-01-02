import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import postcss from "postcss";
import { curtainSizePlugin } from "./curtain-size.mjs";

const sized = async (css) => (await postcss([curtainSizePlugin()]).process(css, { from: undefined })).css;

test("the base app's interface is drawn at the Fire TV's size", async () => {
  assert.equal(await sized(".settings-row { height: 100px; font-size: 20px }"), ".settings-row { height: 75px; font-size: 17.7px }");
});

test("the loading ring, its sheet of pictures and the steps through that sheet keep one size", async () => {
  const css = await readFile(new URL("../css/components-06.css", import.meta.url), "utf8");
  const ring = css.slice(css.indexOf(".nuvio-loading-indicator {"));
  const names = [...ring.matchAll(/@keyframes (homeLoadingSprite\d*)/g)].map(([, name]) => name);
  assert.deepEqual(names, ["homeLoadingSprite", "homeLoadingSprite60"]);
  const steps = (text) => text.slice(text.indexOf("@keyframes homeLoadingSprite")).match(/translate\([^)]*\)/g).slice(0, 30);
  assert.deepEqual(steps(await sized(ring)), steps(ring));
});
