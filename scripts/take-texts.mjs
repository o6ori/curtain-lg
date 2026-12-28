/**
 * Copies texts from the Fire TV app in every language it has them in:
 *   node scripts/take-texts.mjs <tv repo> <name or prefix*> ...
 * A text the LG app already has stays as it is. A plural becomes <name>_one and <name>_other.
 */
import fs from "node:fs";
import path from "node:path";

const [repo, ...wanted] = process.argv.slice(2);
if (!repo || !wanted.length) throw new Error("node scripts/take-texts.mjs <tv repo> <name or prefix*> ...");
const RENAMED = { iw: "he", in: "id", no: "no", "b+es+419": "es-419", "b+sr+Latn": "sr-latn", "pt-rBR": "pt-br", "pt-rPT": "pt-pt", "zh-rCN": "zh-cn", "zh-rTW": "zh-tw" };
const from = path.join(repo, "app/src/main/res");
const to = path.join(path.dirname(new URL(import.meta.url).pathname), "../res");
const fits = (name) => wanted.some((one) => (one.endsWith("*") ? name.startsWith(one.slice(0, -1)) : name === one));

const taken = new Set();
for (const folder of fs.readdirSync(from)) {
  if (!/^values/.test(folder)) continue;
  const sources = fs.readdirSync(path.join(from, folder)).filter((name) => name.endsWith(".xml"));
  const tag = folder.slice("values-".length);
  const target = path.join(to, tag ? `values-${RENAMED[tag] || tag}` : "values", "strings.xml");
  if (!fs.existsSync(target)) continue;
  const xml = sources.map((name) => fs.readFileSync(path.join(from, folder, name), "utf8")).join("\n");
  const before = fs.readFileSync(target, "utf8");
  const has = new Set([...before.matchAll(/<string name="([^"]+)"/g)].map((match) => match[1]));
  const lines = [];
  const add = (name, body) => {
    if (has.has(name)) return;
    has.add(name);
    taken.add(name);
    lines.push(`    <string name="${name}">${body}</string>`);
  };
  for (const [, name, body] of xml.matchAll(/<string name="([^"]+)"[^>]*>([\s\S]*?)<\/string>/g)) if (fits(name)) add(name, body);
  for (const [, name, body] of xml.matchAll(/<plurals name="([^"]+)"[^>]*>([\s\S]*?)<\/plurals>/g)) {
    if (!fits(name)) continue;
    for (const [, count, text] of body.matchAll(/<item quantity="(one|other)">([\s\S]*?)<\/item>/g)) add(`${name}_${count}`, text);
  }
  if (lines.length) fs.writeFileSync(target, before.replace(/\s*<\/resources>\s*$/, `\n${lines.join("\n")}\n</resources>\n`));
}
console.log(`${taken.size} texts taken: ${[...taken].join(", ")}`);
