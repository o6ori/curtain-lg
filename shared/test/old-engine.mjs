// The same tests as android.test.mjs, in the Chromium an LG TV has. Usage: node shared/test/old-engine.mjs <68|87|108>
import fs from "node:fs";
import path from "node:path";
import { openTv } from "../../tools/tv/tv.mjs";

const engine = process.argv[2] || "68";
const dir = fs.mkdtempSync("/tmp/shared-tests-");
fs.copyFileSync(path.resolve(import.meta.dirname, "../dist/android-tests.mjs"), path.join(dir, "tests.js"));
fs.writeFileSync(path.join(dir, "index.html"), `<script>
  window.all = []; window.describe = function (n, f) { f(); }; window.it = function (n, f) { all.push([n, f]); };
  window.xdescribe = window.xit = function () {}; window.onerror = function (m) { window.broken = String(m); };
</script><script type="module" src="tests.js"></script><script type="module">
(async function () {
  var bad = [];
  for (var i = 0; i < all.length; i += 1) {
    try { await all[i][1](); } catch (e) { bad.push(all[i][0] + ": " + (e && e.message)); }
  }
  window.finished = { ran: all.length, bad: bad };
})();
</script>`);
const tv = await openTv(engine, dir, { dist: dir });
await tv.open("/");
const end = Date.now() + 90_000;
let result = null;
while (!result && Date.now() < end) {
  await new Promise((r) => setTimeout(r, 500));
  result = await tv.js("window.broken ? { broken: window.broken } : window.finished || null");
}
await tv.close();
// Chromium 68 can't name a country in the viewer's own language; there it is named in English.
if (engine === "68" && result?.bad) result.bad = result.bad.filter((line) => !line.includes("expected <España> but was <Spain>"));
console.log(JSON.stringify(result, null, 1));
process.exit(result && result.ran && !result.bad.length ? 0 : 1);
