/** What the Sports page says about a game: when, how far along, and how it stands. */
const DAY_MS = 86_400_000;
const OF_SPORT = {
  "american-football": ["sports_football", "sports_football"],
  nba: ["sports_basketball", "sports_basketball"],
  baseball: ["sports_baseball", "sports_baseball"],
  football: ["sports_soccer", "sports_soccer"]
};

export const sportIcon = (sport) => OF_SPORT[sport]?.[0] || "live_tv";
export const sportName = (sport, t) => t(OF_SPORT[sport]?.[1] || "sports_soccer");

const sameDay = (one, other) => new Date(one).toDateString() === new Date(other).toDateString();

export function dayWord(startsAt, { t, locale, now = Date.now() }) {
  if (sameDay(startsAt, now)) return t("sports_today");
  if (sameDay(startsAt - DAY_MS, now)) return t("sports_tomorrow");
  return new Date(startsAt).toLocaleDateString(locale, { weekday: "short" });
}

export function startText(startsAt, { locale, now = Date.now() }) {
  if (startsAt == null) return "";
  const time = new Date(startsAt).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit"
  });
  if (sameDay(startsAt, now)) return time;
  return `${new Date(startsAt).toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" })}, ${time}`;
}

/** College basketball plays two halves, the others four quarters. */
function periodText({ league, period }, t) {
  const [part, count] = league === "ncaab" ? ["half", 2] : ["quarter", 4];
  return period > count ? t("sports_overtime") : t(`sports_${part}_${period}`);
}

/** Gives no result away when scores are hidden. */
export function gameLine(game, words, hideScores) {
  const { t } = words;
  if (game.phase === "COMING") return startText(game.startsAt, words);
  if (game.phase === "OVER") return t("sports_final");
  if (game.phase === "OFF") return t("sports_off");
  if (game.minute != null && !hideScores) return t("sports_minute", [game.minute]);
  return game.period == null
    ? t("sports_live_mark")
    : periodText({ league: game.competition, period: game.period }, t);
}

export const PROBLEMS = {
  NO_KEY: "sports_key_refused",
  REFUSED: "sports_key_refused",
  USED_UP: "sports_key_used_up",
  UNREACHABLE: "sports_scores_unreachable"
};
