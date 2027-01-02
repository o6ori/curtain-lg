/** What the settings under "Poster Card" make of the posters, for the pages that draw them. */
import { LayoutPreferences } from "../../../data/local/layoutPreferences.js";
import { STAGE, setPosters } from "./stageGeometry.js";

let drawn = "";

export const PosterLook = {
  /** A page drawn with another look than this one has to be drawn anew. */
  now() {
    const { posterCardWidthDp, posterCardCornerRadiusDp, modernLandscapePostersEnabled, alwaysShowLandscapeClearlogo, showLibraryBadge } = LayoutPreferences.get();
    PosterLook.namedOnly = alwaysShowLandscapeClearlogo;
    PosterLook.badge = showLibraryBadge;
    const look = [posterCardWidthDp, posterCardCornerRadiusDp, modernLandscapePostersEnabled, alwaysShowLandscapeClearlogo, showLibraryBadge].join("|");
    if (look === drawn) return look;
    drawn = look;
    setPosters({ width: posterCardWidthDp, wide: modernLandscapePostersEnabled });
    PosterLook.radius = posterCardCornerRadiusDp * 2;
    PosterLook.writeOn(document.documentElement);
    return look;
  },

  radius: 0,
  /** Wide cards always get the title's logo, also where the picture has one of its own. */
  namedOnly: false,
  /** Titles on the viewer's list have a mark. */
  badge: true,

  writeOn(node) {
    const sizes = { "--pw": STAGE.posterWidth, "--ph": STAGE.posterHeight, "--fw": STAGE.frameWidth, "--pr": PosterLook.radius };
    Object.entries(sizes).forEach(([name, size]) => node.style.setProperty(name, `calc(${Math.round(size * 100) / 100} * var(--cp))`));
  }
};
