/** What a row's answer leaves out about a title (logo, length, wide picture), asked for once the page rests on it. */
import { metaRepository } from "../../../data/repository/metaRepository.js";
import { BoundedCache } from "../../../core/util/boundedCache.js";

const asked = new BoundedCache(300);

const missing = (item) => !item.entry && item.type !== "folder" && (!item.logo || !item.runtime || !item.description || !(item.background || item.landscapePoster));

/** Writes what else is known onto the title itself, so every page has it. Resolves with whether there was any. [all] asks for its age rating too. */
export async function learnFacts(item, { all = false } = {}) {
  if (!missing(item) && !(all && !item.ageRating && !item.entry && item.type !== "folder")) return false;
  const key = `${item.type}:${item.id}`;
  let answer = asked.get(key);
  if (!answer) {
    answer = metaRepository.getMetaFromAllAddons(item.type, item.id).then((one) => (one?.status === "success" ? one.data : null), () => null);
    asked.set(key, answer);
  }
  const meta = await answer;
  if (!meta) return false;
  const more = {};
  for (const name of ["logo", "runtime", "description", "background", "landscapePoster", "released", "releaseInfo", "imdbRating", "ageRating", "status"]) {
    if (!item[name] && meta[name]) more[name] = meta[name];
  }
  if (!item.genres?.length && meta.genres?.length) more.genres = meta.genres;
  Object.assign(item, more);
  return Object.keys(more).length > 0;
}
