import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tmdb } from "./tmdb.mjs";
import { CurtainCore } from "../dist/curtain.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const texts = JSON.parse(readFileSync(path.join(here, "../texts/texts.json"), "utf8"));

export const STARTER = {
  id: "com.linvo.cinemeta", name: "Starter", version: "3", types: ["movie", "series"], resources: ["catalog", "meta"],
  catalogs: ["movie", "series"].flatMap((type) => [
    { type, id: "top", name: "Popular", extra: [{ name: "genre", options: ["Action", "Comedy", "Drama", "Horror"] }, { name: "search" }, { name: "skip" }] },
    { type, id: "year", name: "New", extra: [{ name: "genre", options: ["2026", "2025"], isRequired: true }, { name: "skip" }] }
  ])
};

const meta = (type, id) => ({ id: `tt${id}`, type, name: `${type} ${id}`, poster: `https://pictures.example/${id}.jpg`, releaseInfo: "2024", imdbRating: 7.5 });
function starter(url) {
  const m = url.match(/\/catalog\/(movie|series)\/(\w+)/);
  if (!m) return null;
  const start = m[1] === "movie" ? 301 : 300;
  return { metas: Array.from({ length: 40 }, (_, i) => meta(m[1], start + i * 2)) };
}

/** The shared code as the page starts it, with [answers] for the network. */
export function start({ saved = {}, answers = () => null, ...options } = {}) {
  const asked = [];
  const kept = { ...saved };
  const core = new CurtainCore({
    saved: { ...saved }, texts, language: "en", profile: 1,
    changed: (name, text) => { if (text == null) delete kept[name]; else kept[name] = text; },
    ask: async (verb, url, headers, kind, content) => {
      asked.push({ verb, url, headers, content });
      const own = await answers({ verb, url, headers, kind, content });
      if (own) return { status: own.status || 200, url: own.url, headers: own.headers || { "Content-Type": "application/json" }, text: typeof own.body === "string" ? own.body : JSON.stringify(own.body) };
      const found = url.startsWith("https://api.themoviedb.org/") ? tmdb(url) : url.startsWith("https://starter.example/") ? starter(url) : null;
      return found ? { status: 200, headers: {}, text: JSON.stringify(found) } : { status: 404, headers: {}, text: "{}" };
    },
    ...options
  });
  return { core, asked, kept };
}

export const until = async (test, ms = 8000) => {
  const end = Date.now() + ms;
  for (;;) {
    const value = await test();
    if (value) return value;
    if (Date.now() > end) throw new Error(`waited ${ms} ms for ${test}`);
    await new Promise((done) => setTimeout(done, 20));
  }
};
