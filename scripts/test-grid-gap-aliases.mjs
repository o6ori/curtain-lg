import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bundleCss = await readFile(path.join(rootDir, "dist", "css", "bundle.css"), "utf8");

function ruleBody(selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`${escaped}\\{([^}]*)\\}`).exec(bundleCss);
  assert.ok(match, `expected ${selector} in dist/css/bundle.css`);
  return match[1];
}

test("gap rules keep legacy grid-gap aliases for Tizen 5 Chromium 63", () => {
  for (const [selector, alias, modern] of [
    // Three quarters of what the stylesheets say (curtain-size.mjs).
    [".settings-workspace", "grid-gap:24px", "gap:24px"],
    [".settings-layout-grid", "grid-gap:18px", "gap:18px"],
    [".qr-layout", "grid-gap:27px", "gap:27px"],
    [".player-dialog-item", "grid-column-gap:9px", "column-gap:9px"],
    [".player-dialog-style-item", "grid-column-gap:10.5px", "column-gap:10.5px"]
  ]) {
    const body = ruleBody(selector);
    assert.ok(body.includes(alias), `${selector} must emit ${alias}`);
    assert.ok(body.includes(modern), `${selector} must keep ${modern}`);
    assert.ok(body.indexOf(alias) < body.indexOf(modern), `${alias} must precede ${modern}`);
  }
});
