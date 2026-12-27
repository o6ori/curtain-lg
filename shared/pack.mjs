// Puts the built shared code and what it reads where the LG app's build picks it up: assets/curtain. The result is kept in
// git, so that building the LG app needs no Java. Usage: node pack.mjs <path to the Fire TV app>
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const android = path.join(path.resolve(process.argv[2] || path.join(here, "../../tv-app")), "app/src/main/assets");
const out = path.join(here, "../assets/curtain");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const entryPoints = [path.join(here, "build/compileSync/js/main/productionLibrary/kotlin/curtain.mjs")];
const shared = { entryPoints, bundle: true, minify: true, target: "chrome68", legalComments: "none", logLevel: "error" };
await Promise.all([
  build({ ...shared, format: "iife", globalName: "CurtainShared", outfile: path.join(out, "core.js") }),
  build({ ...shared, format: "esm", outfile: path.join(here, "dist/curtain.mjs") })
]);

// A packaged TV app can't fetch its own files, so data comes as scripts too. Text in a string is read faster than an object.
const script = (name, value) => writeFileSync(path.join(out, `${name}.js`), `window.${name === "data" ? "CurtainData" : "CurtainTexts"}=JSON.parse(${JSON.stringify(JSON.stringify(value)).replace(/\u2028|\u2029/g, "")});\n`);
const { en, ...others } = JSON.parse(readFileSync(path.join(here, "texts/texts.json"), "utf8"));
const read = ["scout_awards.json", "scout_keywords.json", "scout_occasions.json"];
script("data", {
  texts: { en },
  assets: Object.fromEntries(read.map((name) => [name, readFileSync(path.join(android, name), "utf8")])),
  pictures: readdirSync(path.join(android, "scout_art")).map((name) => `scout_art/${name}`)
});
script("texts", others);
cpSync(path.join(android, "scout_art"), path.join(out, "scout_art"), { recursive: true });
