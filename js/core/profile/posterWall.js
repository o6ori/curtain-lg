import { LocalStore } from "../storage/localStore.js";
import { ProfileManager } from "./profileManager.js";

/**
 * The slanted wall of posters behind "Who's watching?": the posters each profile last saw on Home (ProfilePosterWall.kt).
 * Only their addresses are kept, on this TV.
 */
const KEY = "profilePosterWall";
const COLUMNS = 8;
const ROWS = 3;
const MOST = COLUMNS * ROWS;
const TMDB = /^(https?:\/\/image\.tmdb\.org\/t\/p\/)(?:w\d+|original)(\/.+)$/i;

const all = () => {
  const kept = LocalStore.get(KEY, null);
  return kept && typeof kept === "object" ? kept : {};
};

/** One of each row in turn, so the wall is as mixed as Home is. */
export function wallOf(rows) {
  const posters = new Set();
  const longest = Math.max(0, ...rows.map((row) => row.items.length));
  for (let at = 0; at < longest && posters.size < MOST; at += 1) {
    rows.forEach((row) => {
      const poster = String(row.items[at]?.poster || "");
      if (/^https?:/i.test(poster) && posters.size < MOST) posters.add(poster.replace(TMDB, "$1w185$2"));
    });
  }
  return [...posters];
}

export const PosterWall = {
  remember(rows, profile = ProfileManager.getActiveProfileId() || "1") {
    const posters = wallOf(rows);
    const kept = all();
    if (!posters.length || JSON.stringify(kept[profile]) === JSON.stringify(posters)) return;
    const here = new Set((LocalStore.get("profiles", null) || []).map(({ id }) => String(id)));
    Object.keys(kept).forEach((id) => here.has(id) || delete kept[id]);
    LocalStore.set(KEY, { ...kept, [profile]: posters });
  },

  /** Draws the wall of [profile] into [layer]; a profile without posters leaves what is there. */
  show(layer, profile) {
    const posters = all()[profile];
    if (!layer || !Array.isArray(posters) || !posters.length || layer.dataset.wall === String(profile)) return;
    layer.dataset.wall = String(profile);
    const wall = document.createElement("div");
    wall.className = "poster-wall";
    for (let column = 0; column < COLUMNS; column += 1) {
      const strip = document.createElement("div");
      for (let row = 0; row < ROWS; row += 1) {
        const tile = document.createElement("img");
        tile.alt = "";
        tile.onload = () => wall.classList.add("drawn");
        tile.onerror = () => (tile.style.visibility = "hidden");
        tile.src = posters[(column * ROWS + row) % posters.length];
        strip.append(tile);
      }
      wall.append(strip);
    }
    layer.textContent = "";
    layer.append(wall);
  }
};
