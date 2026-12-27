/** The cards of the Sports page as SportsScreen.kt draws them: games in their teams' colours, and what links offer. */
import { loadPicture } from "./pictures.js";
import { dayWord, gameLine, sportIcon, startText } from "./sportsWords.js";
import { colourOf } from "./teamColour.js";

export const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
};

export const glyph = (name) => {
  const node = make("material-icons sp-icon", name);
  node.setAttribute("aria-hidden", "true");
  return node;
};

function badge(game, words) {
  const { t } = words;
  if (game.phase === "ON") return liveBadge(t);
  return make(
    "sp-badge",
    game.phase === "OVER"
      ? t("sports_final")
      : game.phase === "OFF"
        ? t("sports_off_mark")
        : dayWord(game.startsAt, words)
  );
}

const liveBadge = (t) => make("sp-badge live", t("sports_live_mark"));

function logo(url) {
  const node = make("sp-logo");
  if (url) {
    void loadPicture(url).then((image) => {
      if (image) node.append(image);
      // Without its badge a team starts where the badge would.
      else node.classList.add("gone");
    });
  } else node.classList.add("gone");
  return node;
}

/** Puts the colour of [team] on [node] as --team, now or once its badge has been read. */
function paint(node, name, team) {
  const set = (colour) => node.style.setProperty(name, colour);
  const now = colourOf(team.logo, set);
  if (now) set(now);
}

const head = (icon, label, mark) => {
  const node = make("sp-head");
  node.append(glyph(icon), make("sp-head-name", label));
  if (mark) node.append(mark);
  return node;
};

const foot = (line, chip) => {
  const node = make("sp-foot");
  node.append(make("sp-line", line));
  if (chip) node.append(make("sp-chip-small", chip));
  return node;
};

function gameFace(node, card, words, { opening, hideScores }) {
  const { game, event } = card;
  const most = Math.max(...game.sides.map(({ points }) => points ?? -1));
  node.append(
    head(sportIcon(game.sport), game.league, badge(game, words)),
    ...game.sides.map((team) => {
      const row = make("sp-team");
      paint(row, "--team", team);
      row.append(logo(team.logo));
      if (team.followed) row.append(glyph("star"));
      row.append(make("sp-team-name", team.short));
      if (team.points != null)
        row.append(make(`sp-points${team.points === most ? " most" : ""}`, String(team.points)));
      return row;
    }),
    foot(
      opening ? words.t("sports_opening") : gameLine(game, words, hideScores),
      event?.title || words.t("sports_no_link_short")
    )
  );
}

/** A picture of the game in the card's own shape fills it; a badge or a banner would lose its edges. */
const fillsCard = ({ naturalWidth, naturalHeight }) =>
  naturalWidth / naturalHeight >= 1.5 && naturalWidth / naturalHeight <= 2.1;

function eventFace(node, { event, live }, words, { opening }) {
  const art = make("sp-art");
  // Under the picture, so that a channel whose logo is gone still says what it is.
  art.append(make("sp-art-name", event.title));
  // Without a time nothing is known: it may be a channel that is always on, or a game days away.
  const mark = live
    ? liveBadge(words.t)
    : event.startsAt == null
      ? null
      : make("sp-badge", dayWord(event.startsAt, words));
  node.append(
    head("live_tv", event.group || event.from, mark),
    art,
    foot(
      opening ? words.t("sports_opening") : event.title,
      live ? "" : startText(event.startsAt, words)
    )
  );
  if (event.artwork) {
    void loadPicture(event.artwork).then((image) => {
      if (!image) return;
      node.classList.toggle("filled", fillsCard(image));
      art.append(image);
    });
  }
}

export function sportsCard(card, words, state) {
  const node = make("sp-card");
  node.dataset.card = card.id;
  if (card.game) gameFace(node, card, words, state);
  else eventFace(node, card, words, state);
  return node;
}

/** One large game in its two teams' colours, with a dot for each of the others. */
export function featuredCard(card, at, count, words, { opening, hideScores }) {
  const { game, event } = card;
  const { t } = words;
  const [first, second] = game.sides;
  const node = make("sp-large");
  paint(node, "--one", first);
  paint(node, "--two", second);
  const known = first.points != null && second.points != null;
  const middle = make("sp-large-middle");
  middle.append(
    logo(first.logo),
    make("sp-large-name", first.short),
    make("sp-score", known ? `${first.points} \u2013 ${second.points}` : t("sports_versus")),
    make("sp-large-name end", second.short),
    logo(second.logo)
  );
  const line = [game.league, gameLine(game, words, hideScores), event?.title || t("sports_no_link")]
    .filter(Boolean)
    .join("  \u00B7  ");
  const bottom = make("sp-large-bottom");
  bottom.append(make("sp-line", opening ? t("sports_opening") : line));
  if (count > 1) {
    const dots = make("sp-dots");
    dots.append(...Array.from({ length: count }, (_, dot) => make(dot === at ? "on" : "")));
    bottom.append(dots);
  }
  node.append(
    make("sp-large-half one"),
    make("sp-large-half two"),
    make("sp-large-shade"),
    badge(game, words),
    glyph(sportIcon(game.sport)),
    middle,
    bottom
  );
  return node;
}
