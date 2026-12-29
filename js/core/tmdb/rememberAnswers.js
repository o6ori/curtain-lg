/**
 * TMDB says the same about a title for a while, and it is asked for the same thing from several places: Home while the
 * remote rests on a title, the title's page, and the page again when it is opened once more.
 */
import { TmdbSettingsStore } from "../../data/local/tmdbSettingsStore.js";
import { BoundedCache } from "../util/boundedCache.js";

const KEPT = 120;
const KEEP_MS = 30 * 60 * 1000;

const isAnswer = (value) => value !== null && value !== undefined && !(Array.isArray(value) && !value.length) && !(value instanceof Map && !value.size);

/** [service] with the methods called [names] answering at once what they were asked before. Failures are asked again. */
export function rememberAnswers(service, names) {
  const answers = new BoundedCache(KEPT);
  names.forEach((name) => {
    const ask = service[name];
    service[name] = function remembered(question = {}) {
      const key = JSON.stringify([name, question, TmdbSettingsStore.get()]);
      const known = answers.get(key);
      if (known && Date.now() - known.at < KEEP_MS) return known.answer;
      const entry = { at: Date.now(), answer: ask.call(this, question) };
      const forget = () => {
        if (answers.get(key) === entry) answers.delete(key);
      };
      answers.set(key, entry);
      Promise.resolve(entry.answer).then((value) => isAnswer(value) || forget(), forget);
      return entry.answer;
    };
  });
  return service;
}
