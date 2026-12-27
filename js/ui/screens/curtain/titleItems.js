/** Titles from the add-ons, from Curtain's own rows and from what was half watched, in the one shape the pages use. */

const text = (value) => String(value == null ? "" : value).trim();

export const itemOf = (title, row = {}) => ({
  ...title,
  id: text(title.id),
  type: text(title.rawType || title.type || row.type) || "movie",
  title: text(title.name || title.title || title.id),
  addonBaseUrl: title.addonBaseUrl || row.addonBaseUrl || "",
  addonId: title.addonId || row.addonId || "",
  addonName: title.addonName || row.addonName || "",
  catalogType: row.type || title.type || "movie"
});

/** A tile of a collection, such as a streaming service. */
export const tileOf = (folder, collection) => ({
  id: text(folder.id),
  type: "folder",
  title: text(folder.title),
  poster: folder.coverImageUrl || "",
  background: folder.heroBackdropUrl || collection.backdropImageUrl || "",
  logo: folder.titleLogoUrl || "",
  folder,
  collection
});

export function watchedShare(item) {
  const percent = Number(item.progressPercent);
  const share = percent > 0 ? percent / 100 : Number(item.positionMs) / Number(item.durationMs);
  return share > 0 && Number.isFinite(share) ? Math.min(1, share) : 0;
}

/** Something to go on with: where it stands, and which episode. */
export function continueItemOf(entry, label = "") {
  const season = Number(entry.season);
  const episode = Number(entry.episode);
  const numbered = season >= 0 && episode > 0 ? `S${season} E${episode}` : "";
  return {
    ...itemOf({ ...entry, id: entry.contentId, rawType: entry.contentType || entry.type, name: entry.title }),
    runtime: entry.runtimeMinutes || "",
    description: entry.episodeDescription || entry.description || "",
    episodeLine: numbered ? [numbered, text(entry.episodeTitle)].filter(Boolean).join("  •  ") : "",
    label: entry.isNextUp ? label : "",
    progress: entry.isNextUp ? 0 : watchedShare(entry),
    entry
  };
}
