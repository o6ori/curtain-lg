/** The titles behind a tile of one of Curtain's collections, such as a streaming service, as pages of a catalog. */
const BASE = "curtain-tile:";

let core = null;
let tiles = new Map();
let tell = null;
/** Home shows last time's tiles before the shared code runs, so one can be opened before it is known what is in it. */
export const tilesKnown = new Promise((resolve) => (tell = resolve));
const LONGEST_WAIT_MS = 10000;

/** Tiles that no row of Home has, such as those of More filters: known from the moment they are opened. */
const opened = new Map();

export function openedTile(running, collection, folder) {
  core = core || running;
  opened.set(`${collection.id}/${folder.id}`, folder);
  tell();
  return tileParams(collection, folder);
}

export const isTileBase = (url) => String(url || "").startsWith(BASE);

export function setTiles(running, collections) {
  core = running;
  tiles = new Map(collections.flatMap((collection) => (collection.folders || []).map((folder) => [`${collection.id}/${folder.id}`, folder])));
  tell();
}

/** One tile of a collection as it is now, or null. */
export const tile = (collectionId, folderId) => tiles.get(`${collectionId}/${folderId}`) || null;

/** A page of the titles of [source], which is shaped like a tile's own. */
export const readSource = (source, page) => core.source(source, page);

/** What the page with all titles of a tile needs to know. */
export const tileParams = (collection, folder) => ({
  addonBaseUrl: BASE,
  addonId: "curtain",
  addonName: "",
  catalogId: `${collection.id}/${folder.id}`,
  catalogName: folder.title,
  type: "mixed",
  supportsSkip: true
});

/** [pages] pages in: one page of every source of the tile, their titles taken in turn. */
export async function readTile(id, pages = 0) {
  if (!core) await Promise.race([tilesKnown, new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS))]);
  const folder = tiles.get(id) || opened.get(id);
  if (!core || !folder) return { status: "error", message: "not ready" };
  const read = await Promise.all((folder.sources || []).map((source) => core.source(source, pages + 1).catch(() => null)));
  const rows = read.filter((row) => row?.items?.length);
  if (!rows.length && read.some((row) => row == null) && !pages) return { status: "error", message: "no answer" };
  const items = [];
  const seen = new Set();
  for (let at = 0; rows.some((row) => at < row.items.length); at += 1) {
    for (const row of rows) {
      const title = row.items[at];
      if (!title || seen.has(`${title.rawType}:${title.id}`)) continue;
      seen.add(`${title.rawType}:${title.id}`);
      items.push({ ...title, type: title.rawType || title.type });
    }
  }
  const hasMore = rows.some((row) => row.hasMore);
  return {
    status: "success",
    data: { addonId: "curtain", addonName: "", addonBaseUrl: BASE, catalogId: id, catalogName: folder.title, apiType: "mixed", items, isLoading: false, hasMore, supportsSkip: true, skipStep: 1, currentPage: pages, nextSkip: pages + 1 }
  };
}
