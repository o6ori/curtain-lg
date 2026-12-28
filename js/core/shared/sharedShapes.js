/** The page's own shapes, turned into the ones the Fire TV app uses. */

const text = (value) => (value == null || value === "" ? null : String(value));
const whole = (value) => (value == null || value === "" || !Number.isFinite(Number(value)) ? null : Math.trunc(Number(value)));

export function manifestOf(addon) {
  return {
    id: addon.id,
    name: addon.displayName || addon.name,
    version: addon.version,
    description: text(addon.description),
    logo: text(addon.logo),
    types: addon.rawTypes || addon.types || [],
    idPrefixes: addon.idPrefixes || [],
    resources: (addon.resources || []).map((one) => (typeof one === "string" ? one : { name: one.name, types: one.types || [], idPrefixes: one.idPrefixes || null })),
    catalogs: (addon.catalogs || []).map((catalog) => ({
      type: catalog.apiType,
      id: catalog.id,
      name: catalog.name,
      pageSize: whole(catalog.pageSize),
      ...(catalog.hasExplicitShowInHome ? { showInHome: catalog.showInHome } : {}),
      extra: (catalog.extra || []).map((extra) => ({ name: extra.name, isRequired: extra.isRequired, options: extra.options || null, default: extra.defaultValue || null })),
      extraSupported: catalog.extraSupported || [],
      extraRequired: catalog.extraRequired || []
    }))
  };
}

export const progressOf = (item) => ({
  contentId: item.contentId,
  contentType: item.contentType || "movie",
  name: item.title || item.name || "",
  poster: text(item.poster),
  backdrop: text(item.background || item.backdrop),
  logo: text(item.logo),
  videoId: item.videoId || item.contentId,
  season: whole(item.season),
  episode: whole(item.episode),
  episodeTitle: text(item.episodeTitle),
  position: whole(item.positionMs) || 0,
  duration: whole(item.durationMs) || 0,
  lastWatched: whole(item.updatedAt) || 0
});

/** A show with its episodes, for the mixes. */
export const showOf = (meta) => ({
  id: String(meta.id),
  type: meta.type || "series",
  name: meta.name || meta.title || "",
  poster: text(meta.poster),
  background: text(meta.background),
  logo: text(meta.logo),
  description: text(meta.description),
  releaseInfo: text(meta.releaseInfo),
  genres: Array.isArray(meta.genres) ? meta.genres.map(String) : [],
  videos: (Array.isArray(meta.videos) ? meta.videos : []).map((video) => ({
    id: String(video.id),
    title: String(video.title || video.name || ""),
    released: text(video.released),
    thumbnail: text(video.thumbnail),
    season: whole(video.season),
    episode: whole(video.episode ?? video.number),
    overview: text(video.overview || video.description),
    runtime: whole(Number.parseInt(video.runtime, 10)),
    available: typeof video.available === "boolean" ? video.available : null
  }))
});

export const watchedOf = (item) => ({
  contentId: item.contentId,
  contentType: item.contentType || "movie",
  title: item.title || "",
  season: whole(item.season),
  episode: whole(item.episode),
  watchedAt: whole(item.watchedAt) || 0
});

export const savedOf = (item) => ({
  id: item.contentId,
  type: item.contentType || "movie",
  name: item.title || item.name || "",
  poster: text(item.poster),
  background: text(item.background),
  logo: text(item.logo),
  description: text(item.description),
  releaseInfo: text(item.releaseInfo),
  imdbRating: Number.isFinite(Number.parseFloat(item.imdbRating)) ? Number.parseFloat(item.imdbRating) : null,
  genres: Array.isArray(item.genres) ? item.genres.map(String) : [],
  listedAt: whole(item.updatedAt) || 0
});

export function streamOf(stream) {
  const raw = stream.raw || {};
  const pick = (name) => (stream[name] === undefined ? raw[name] : stream[name]);
  const status = stream.debridCacheStatus;
  const hints = pick("behaviorHints") || {};
  return {
    name: text(pick("name")),
    title: text(raw.title === undefined ? stream.title : raw.title),
    description: text(pick("description")),
    url: text(pick("url")),
    ytId: text(pick("ytId")),
    infoHash: text(pick("infoHash")),
    fileIdx: whole(pick("fileIdx")),
    externalUrl: text(pick("externalUrl")),
    addonName: stream.addonName || "",
    addonLogo: text(stream.addonLogo),
    sources: Array.isArray(pick("sources")) ? pick("sources").map(String) : null,
    behaviorHints: { bingeGroup: text(hints.bingeGroup), filename: text(hints.filename), videoSize: whole(hints.videoSize) },
    clientResolve: pick("clientResolve") || null,
    debridCacheStatus: status?.state ? { providerId: status.providerId || "", providerName: status.providerName || "", state: status.state } : null
  };
}
