// Copies the shared part of Curtain's Android code (files.txt) out of the Fire TV app and turns the few things that only
// exist on Android into their stand-ins in src/compat. Usage: node sync.mjs <path to the Fire TV app>
import { mkdirSync, readFileSync, readdirSync, existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(process.argv[2] || path.join(here, "../../tv-app"));
const source = path.join(app, "app/src/main/java/com/nuvio/tv");
const files = readFileSync(path.join(here, "files.txt"), "utf8").split("\n").filter(Boolean);
/** What crosses between the page and the shared code, so it can be read from and written to JavaScript. */
const crossing = new Set(["Addon", "CatalogRow", "MetaPreview", "MetaLink", "MetaBehaviorHints", "MetaTrailer", "MDBListSettings", "MDBListRatings",
  "Collection", "ScoutMix", "WatchProgress", "WatchedItem", "LibraryModels", "Stream", "StreamBadge", "Subtitle", "ScoutPicks", "Scout", "ServerItemRef"].map((n) => `domain/model/${n}.kt`));
const patches = existsSync(path.join(here, "patches.mjs")) ? (await import("./patches.mjs")).default : {};


function turn(text, file) {
  let s = text;
  const pkg = s.match(/^package ([\w.]+)/m)[1];
  s = s
    .replace(/@JsonClass\(generateAdapter = true\)/g, "@kotlinx.serialization.Serializable")
    .replace(/@(?:field:)?Json\(name = /g, "@kotlinx.serialization.SerialName(")
    .replace(/^import com\.squareup\.moshi\.Json(Class)?\n/gm, "")
    .replace(/^import kotlin\.concurrent\.Volatile\n/gm, "")
    .replace(/\bkotlin\.concurrent\.thread\(/g, "jvm.thread(")
    .replace(/@com\.squareup\.moshi\.JsonClass\(generateAdapter = true\)/g, "@kotlinx.serialization.Serializable")
    .replace(/@file:OptIn\([^)]*\)\n/g, "")
    .replace(/\bcom\.squareup\.moshi\.Json\b\(name = /g, "kotlinx.serialization.SerialName(");
  s = s.replace(/file:\/\/\/android_asset\//g, "assets/curtain/");
  if (file.startsWith("data/remote/api/")) {
    s = s.replace(/^import retrofit2\.http\..*\n/gm, "").replace(/@(HTTP|GET|POST|PUT|DELETE|PATCH|Path|Query|QueryMap|Header|Field|Part|Body|Url|Headers|FormUrlEncoded|Multipart)\b(\((?:[^()"]|"[^"]*")*\))?[ \t]*\n?/g, "");
  }
  if (file.startsWith("data/remote/dto/")) s = s.replace(/\bAny\b(?=\??[>,)\s])/g, "@kotlinx.serialization.Contextual Any");
  if (crossing.has(file)) s = s.replace(/(?<!Serializable\n)^((?:internal )?(?:data class|sealed interface|sealed class) )/gm, "@kotlinx.serialization.Serializable\n$1");
  const change = patches[file];
  if (typeof change === "function") s = change(s);
  else for (const [from, to] of change || []) {
    if (typeof from === "string" ? !s.includes(from) : !from.test(s)) throw new Error(`${file}: nothing to replace for ${from}`);
    s = s.replace(from, to);
  }
  const at = s.indexOf(`package ${pkg}`) + `package ${pkg}`.length;
  return `${s.slice(0, at)}\n\nimport jvm.*${s.slice(at)}`;
}


rmSync(path.join(here, "src/android"), { recursive: true, force: true });
rmSync(path.join(here, "src/generated"), { recursive: true, force: true });
const strings = new Set();
const plurals = new Set();
const apis = [];
for (const file of files) {
  const original = readFileSync(path.join(source, file), "utf8");
  for (const m of original.matchAll(/R\.string\.(\w+)/g)) strings.add(m[1]);
  for (const m of original.matchAll(/R\.plurals\.(\w+)/g)) plurals.add(m[1]);
  if (file.startsWith("data/remote/api/") && /^(internal )?interface \w+Api\b/m.test(original)) apis.push([file, original]);
  const target = path.join(here, "src/android", file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, turn(original, file));
}
const testSource = path.join(app, "app/src/test/java/com/nuvio/tv");
rmSync(path.join(here, "src/androidTest"), { recursive: true, force: true });
for (const file of readFileSync(path.join(here, "tests.txt"), "utf8").split("\n").filter(Boolean)) {
  const target = path.join(here, "src/androidTest", file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, turn(readFileSync(path.join(testSource, file), "utf8"), `test/${file}`)
    .replace(/private fun (\w+\(.*\)) = runBlocking/g, "private suspend fun $1 = kotlinx.coroutines.coroutineScope").replace(/^@(RunWith|Config)\(.*\)\n/gm, "").replace(/^import org\.(robolectric|junit\.runner).*\n/gm, "")
    .replace(/@Test\(timeout = \d+\)/g, "@Test").replace(".addLast(KotlinJsonAdapterFactory())", "").replace(/^import com\.squareup\.moshi\.kotlin.*\n/m, "")
    .replace(/^import org\.junit\.Test$/m, "import kotlin.test.Test").replace(/^import org\.junit\.Assert\.\*$/m, ["assertEquals", "assertTrue", "assertFalse", "assertThrows", "assertNull"].map((n) => `import org.junit.Assert.${n}`).join("\n")).replace(/^import org\.junit\.(Before|After)$/gm, "import kotlin.test.$1Test as $1"));
}
for (const name of readFileSync(path.join(here, "strings.txt"), "utf8").split("\n").filter(Boolean)) strings.add(name);
const counted = new Set(plurals);
for (const file of readdirSync(path.join(here, "src/lg"))) {
  const own = readFileSync(path.join(here, "src/lg", file), "utf8");
  for (const m of own.matchAll(/R\.string\.(\w+)/g)) strings.add(m[1]);
  for (const m of own.matchAll(/Texts\.counted\("(\w+)"/g)) counted.add(m[1]);
}
writeStrings();
writeNames();
apis.forEach(([file, text]) => writeApi(file, text));
console.log(`${files.length} files, ${strings.size} texts, ${apis.length} services`);

/** The interface's annotations, written out as calls. */
function writeApi(file, text) {
  const name = text.match(/interface (\w+Api)\b/)[1];
  const imports = [...text.matchAll(/^import (?!com\.squareup|retrofit2\.http)([\w.]+)$/gm)].map((m) => m[0]);
  const functions = [];
  const start = text.indexOf(`interface ${name}`);
  const fn = /((?:@\w+(?:\((?:[^()"]|"[^"]*")*\))?\s*)+)suspend fun (\w+)\(([\s\S]*?)\n?\s*\): Response<([\s\S]*?)>\n/g;
  for (const [, notes, fnName, params, type] of text.slice(start).matchAll(fn)) {
    const own = notes.match(/@HTTP\(method = "(\w+)", path = "([^"]*)"/);
    const [, verb, address = ""] = own || notes.match(/@(GET|POST|PUT|DELETE|PATCH)(?:\("([^"]*)"\))?/) || [];
    if (!verb) throw new Error(`${file}: ${fnName} has no verb`);
    const args = splitParams(params).map((p) => {
      const m = p.match(/^@(\w+)(?:\((?:value = )?"?([^"),]*)"?[^)]*\))?\s*(\w+)\s*:\s*([^=]+?)(?:\s*=\s*([\s\S]+))?$/);
      if (!m) throw new Error(`${file}: ${fnName}: ${p}`);
      return { note: m[1], key: m[2] || "", name: m[3], type: m[4].trim() };
    });
    const steps = args.map(({ note, key, name: arg }) => {
      switch (note) {
        case "Path": return `path("${key}", ${arg})`;
        case "Query": return `query("${key}", ${arg})`;
        case "QueryMap": return `queries(${arg})`;
        case "Header": return `header("${key}", ${arg})`;
        case "Field": return `field("${key}", ${arg})`;
        case "Part": return `field("${key}", ${arg})`;
        case "Body": return `json(${arg})`;
        case "Url": return `url(${arg})`;
        default: throw new Error(`${file}: ${fnName}: @${note}`);
      }
    });
    const end = type === "ResponseBody" ? "raw()" : type === "Unit" ? "empty()" : `answer<${type}>()`;
    functions.push(
      `    override suspend fun ${fnName}(${args.map((a) => `${a.name}: ${a.type}`).join(", ")}): Response<${type}> =\n` +
        `        http.ask("${verb}", base, "${address.replace(/\$/g, "\\$")}") { ${steps.join("; ")} }.${end}\n`
    );
  }
  const count = (text.slice(start).match(/suspend fun /g) || []).length;
  if (functions.length !== count) throw new Error(`${file}: ${functions.length} of ${count} functions read`);
  const pkg = text.match(/^package (.*)$/m)[1];
  const target = path.join(here, "src/generated", `${name}Web.kt`);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target,
    `package ${pkg}\n\n${[...new Set([...imports, "import retrofit2.*"])].join("\n")}\n\n` +
      `class ${name}Web(private val http: WebHttp, private val base: String) : ${name} {\n${functions.join("\n")}}\n`);
}

function splitParams(text) {
  const parts = [];
  let depth = 0;
  let part = "";
  let quoted = false;
  for (const c of text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "")) {
    if (c === '"') quoted = !quoted;
    if (quoted) { part += c; continue; }
    if ("(<".includes(c)) depth += 1;
    if (")>".includes(c)) depth -= 1;
    if (c === "," && depth === 0) { parts.push(part.trim()); part = ""; } else part += c;
  }
  if (part.trim()) parts.push(part.trim());
  return parts;
}

/** The texts the shared code asks for, in every language the app has. */
function writeStrings() {
  const res = path.join(app, "app/src/main/res");
  const names = [...strings].sort();
  const out = {};
  for (const dir of readdirSync(res).filter((d) => /^values(-|$)/.test(d))) {
    const xml = readdirSync(path.join(res, dir)).filter((f) => f.endsWith(".xml")).map((f) => readFileSync(path.join(res, dir, f), "utf8")).join("\n");
    const found = {};
    for (const [, name, value] of xml.matchAll(/<string name="(\w+)"[^>]*>([\s\S]*?)<\/string>/g)) {
      if (strings.has(name)) found[name] = plain(value);
    }
    // A text that goes by a number is kept as "name#one", "name#other" and so on.
    for (const [, name, forms] of xml.matchAll(/<plurals name="(\w+)"[^>]*>([\s\S]*?)<\/plurals>/g)) {
      if (counted.has(name)) for (const [, form, value] of forms.matchAll(/<item quantity="(\w+)">([\s\S]*?)<\/item>/g)) found[`${name}#${form}`] = plain(value);
    }
    if (Object.keys(found).length) out[dir === "values" ? "en" : dir.slice(7).replace("-r", "-")] = found;
  }
  const missing = names.filter((n) => !(n in out.en));
  if (missing.length) throw new Error(`no text for ${missing}`);
  mkdirSync(path.join(here, "src/generated"), { recursive: true });
  writeFileSync(path.join(here, "src/generated/R.kt"),
    `package com.nuvio.tv\n\nobject R {\n    object string {\n${names.map((n, i) => `        const val ${n} = ${i + 1}`).join("\n")}\n    }\n` +
      `    val names = arrayOf(${names.map((n) => `"${n}"`).join(", ")})\n}\n`);
  mkdirSync(path.join(here, "texts"), { recursive: true });
  writeFileSync(path.join(here, "texts/texts.json"), JSON.stringify(out));
}

function plain(value) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, "&")
    .replace(/\\n/g, "\n").replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(['"@?])/g, "$1");
}

/** English names of languages and countries, for engines before Chromium 81, which have none. */
function writeNames() {
  const letters = "abcdefghijklmnopqrstuvwxyz".split("");
  const pairs = letters.flatMap((a) => letters.map((b) => a + b));
  const named = (type, codes) => {
    const names = new Intl.DisplayNames(["en"], { type, fallback: "none" });
    return codes.map((code) => [code, names.of(code)]).filter(([, name]) => name).map(([code, name]) => `${code}=${name}`).join("|");
  };
  writeFileSync(path.join(here, "src/generated/EnglishNames.kt"),
    `package lg\n\ninternal val englishNames: Map<String, Map<String, String>> = mapOf(\n` +
      `    "language" to "${named("language", pairs)}",\n    "region" to "${named("region", pairs.map((p) => p.toUpperCase()))}"\n` +
      `).mapValues { (_, all) -> all.split('|').associate { it.substringBefore('=') to it.substringAfter('=') } }\n`);
}
