/**
 * Where the remote goes on the pause screen, as in V2PauseScreen.kt: ways out at the top, the three thumbs in the middle,
 * Play and the timeline under them, and the choices of audio, subtitles and the rest at the bottom.
 */
export const THUMBS = ["NOT_FOR_ME", "LIKE", "LOVE"];
const BESIDE = { left: -1, right: 1 };

/** The rows of the screen by name; a row that is not there is empty. */
export function pauseRows({ next = false, rates = false, choices = [] } = {}) {
  return {
    out: next ? ["back", "restart", "next"] : ["back", "restart"],
    thumbs: rates ? THUMBS.map((thumb) => `thumb:${thumb}`) : [],
    film: ["play", "bar"],
    choices: choices.map((action) => `choice:${action}`)
  };
}

const rowOf = (rows, at) => Object.values(rows).find((row) => row.includes(at));

/** Stays where it was when that is still there, else on Play. */
export const pauseLanding = (rows, at) => (rowOf(rows, at) || at === "skip" ? at : "play");

/** What a press leads to. [skip] says that the Skip button stands above the timeline; on "bar", left and right belong to the film. */
export function pauseStep(rows, at, way, skip = false) {
  const { thumbs, film, choices } = rows;
  if (at === "skip") return way === "up" ? "restart" : way === "down" ? "bar" : at;
  const row = rowOf(rows, at) || film;
  if (BESIDE[way]) {
    if (at === "bar") return at;
    return row[row.indexOf(at) + BESIDE[way]] || at;
  }
  if (row === choices) return way === "up" ? "play" : at;
  if (row === film) return way === "up" ? (skip ? "skip" : thumbs[0] || "restart") : choices[0] || at;
  if (row === thumbs) return way === "up" ? "restart" : "play";
  return way === "down" ? thumbs[0] || "play" : at;
}

/** The line at the top right: which episode, or the year of a film. */
export function pauseEpisode({ season, episode, title, year }, t) {
  if (season == null || episode == null) return String(year || "");
  return title ? t("pause_screen_episode", [season, episode, title]) : t("season_episode_format", [season, episode]);
}
