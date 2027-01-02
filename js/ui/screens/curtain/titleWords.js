import { I18n } from "../../../i18n/index.js";
import { formatRuntimeText } from "./titleTimes.js";

const t = (key, fallback) => I18n.t(key, {}, { fallback });

const known = (value) => String(value == null ? "" : value).trim();

/** A film or a show, whatever the add-on calls it. */
export const isSeries = (type) => /^(series|show|tvshow|anime)$/i.test(known(type));

export function dateOf(item) {
  const released = Date.parse(known(item.released));
  if (Number.isFinite(released) && !isSeries(item.type)) {
    return new Date(released).toLocaleDateString(I18n.getLocale(), { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  }
  return known(item.releaseInfo).replace(/[-–]$/, "");
}

/** The line in the spotlight: short, and only what is known. */
export function spotFacts(item) {
  const [year] = known(item.released || item.releaseInfo || item.year).match(/\d{4}/) || [];
  return [
    isSeries(item.type) ? t("type_series", "Series") : t("type_movie", "Movie"),
    known(item.genres?.[0]),
    year,
    formatRuntimeText(item.runtime ?? item.runtimeMinutes),
    known(item.ageRating)
  ].filter(Boolean);
}

/** The lines under the wide frame: what it is, why it is here, its badges and what it is about. */
export function titleWords(item) {
  if (item.type === "folder") return { facts: [item.collection?.title].filter(Boolean), reason: "", badges: [], imdb: "", about: "" };
  const rating = Number.parseFloat(item.imdbRating);
  return {
    facts: [
      isSeries(item.type) ? t("type_series", "Series") : t("type_movie", "Movie"),
      known(item.genres?.[0]),
      formatRuntimeText(item.runtime ?? item.runtimeMinutes),
      dateOf(item)
    ].filter(Boolean),
    reason: known(item.scoutReason || item.episodeLine),
    badges: [known(item.ageRating), known(item.status).toUpperCase()].filter(Boolean),
    imdb: rating > 0 ? rating.toFixed(1) : "",
    about: known(item.description)
  };
}
