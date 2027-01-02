/**
 * Sports, as SportsScreen.kt lays it out: what to show across the top, one large game, then a row for what is on, for each
 * league and for each link. What it shows is worked out by the shared code; this file draws it and passes presses on.
 */
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { titleCase } from "../../../core/text/titleCase.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";
import { gameParams } from "../player/playerTwoGames.js";
import { backFromMenu, openMenuPage } from "./openPages.js";
import { featuredCard, glyph, make, sportsCard } from "./sportsCards.js";
import { SportsDialogs } from "./sportsDialogs.js";
import { CARD_STEP, CARDS_ACROSS, lineAfter, scrollFor, sportsLines } from "./sportsLines.js";
import { PROBLEMS, sportIcon, sportName } from "./sportsWords.js";
import { cardAfter, cardsNear } from "./stageGeometry.js";
import { TopMenu } from "./topMenu.js";

const DIRECTIONS = { 37: "left", 38: "up", 39: "right", 40: "down" };
const HOLD_MS = 650;
/** How much of the page is below the menu, in pixels of a 1920 wide screen. */
const ROOM = 1290;
const LINES_AROUND = 1450;
const LONGEST_LIST = 5000;
const LARGE = "featured:";

export const SportsPage = {
  container: null,

  mount() {
    this.container = document.getElementById("sports");
    this.container.style.display = "block";
    if (!this.node) this.build();
    this.container.append(this.node);
    this.open = true;
    this.stirred = Boolean(this.page);
    this.menu.start();
    if (this.at !== "menu" || !this.page) this.go(this.page ? this.at : "large");
    void SharedCore.ready().then(
      (core) => {
        if (!this.open) return;
        this.core = core;
        this.dialogs =
          this.dialogs ||
          new SportsDialogs({
            words: this.words,
            core,
            addFromPhone: () => Router.navigate("phoneSetup"),
            watch: (event) => core.openEvent(event.id),
            pair: (event) => core.pairEvent(event.id)
          });
        this.follow();
        this.stopPlay = core.onSportsPlay((play) => this.play(play));
        core.sportsShown();
      },
      () => null
    );
  },

  build() {
    this.words = { t: (key, params) => I18n.t(key, params || {}), locale: I18n.getLocale() };
    this.node = make("cp-page sp-page");
    this.view = make("sp-view");
    this.track = make("sp-track");
    this.view.append(this.track);
    this.menu = new TopMenu("sports");
    this.pairing = make("sp-pairing");
    this.node.append(this.view, this.menu.node, this.pairing);
    this.filter = "all";
    this.at = "large";
    this.places = new Map();
    this.drawn = new Map();
    this.lines = [];
  },

  /** Asks again whenever another part of the page is chosen: the shared code sorts it out. */
  follow() {
    this.stopTelling?.();
    this.stopTelling = this.core.sportsPage(this.filter, (page) => this.show(page));
  },

  show(told) {
    const { t } = this.words;
    // What is not known yet is not said to be missing.
    const waiting = !told.rows.length && told.waiting.length > 0;
    const names = (list) => list.join(", ");
    const before = this.page;
    this.page = {
      ...told,
      waiting,
      problem: told.problem && t(PROBLEMS[told.problem]),
      notPlaying: told.notPlaying && t("sports_nothing_plays", [told.notPlaying]),
      hint: t("sports_hint"),
      after: [
        told.unreachable.length && t("sports_unreachable", [names(told.unreachable)]),
        // With an empty page the circle says it.
        !waiting && told.waiting.length && t("sports_link_waiting", [names(told.waiting)]),
        told.notNow.length && t("sports_link_not_now", [names(told.notNow)]),
        told.nothing.length && t("sports_link_nothing", [names(told.nothing)]),
        told.cut.length && t("sports_list_cut", [names(told.cut), LONGEST_LIST])
      ].filter(Boolean)
    };
    // Always in sight, as the card it was picked from is far down the page.
    this.pairing.textContent = told.pairing ? t("sports_two_picking", [this.nameOf(told, told.pairing)]) : "";
    // The remote stays on the card it was on when that card moves.
    if (before)
      this.lines
        .filter(({ kind }) => kind === "row" || kind === "large")
        .forEach((line) => this.keepPlace(line));
    this.lines = sportsLines(this.page);
    const here = this.lines.find((line) => line.key === this.at);
    // What comes late still gets the remote, unless a press has been made since.
    const first = this.lines.find((line) => line.stops && line.kind !== "chips")?.key || "chips";
    if (this.at !== "menu" && (!here?.stops || !this.stirred)) this.at = first;
    this.draw();
    this.mark();
  },

  /** The game that waits for a second one. */
  nameOf(told, id) {
    const cards = [...told.featured, ...told.rows.flatMap((row) => row.cards)];
    return cards.find(({ event }) => event?.id === id)?.event.title || "";
  },

  keepPlace(line) {
    const chosen = this.cardsOf(line)[this.places.get(line.key) || 0]?.id;
    const now =
      line.kind === "large"
        ? this.page.featured
        : this.page.rows.find(({ key }) => `row:${key}` === line.key)?.cards;
    if (!now) return this.places.delete(line.key);
    const at = now.findIndex(({ id }) => id === chosen);
    this.places.set(
      line.key,
      at < 0 ? Math.min(this.places.get(line.key) || 0, now.length - 1) : at
    );
  },

  cardsOf(line) {
    return line.kind === "large" ? line.cards || this.page.featured : line.row.cards;
  },

  /** What to show, and the ways to choose and to look things up. */
  chips() {
    const { t } = this.words;
    const { sports, teams, rows } = this.page;
    const live = rows.find(({ key }) => key === "live")?.cards.length || 0;
    return [
      {
        key: "all",
        icon: "grid_view",
        label: live ? t("sports_all_live", [live]) : t("sports_all"),
        filter: "all"
      },
      ...(teams.length && (sports.length || this.filter === "mine")
        ? [{ key: "mine", icon: "star", label: t("sports_mine"), filter: "mine" }]
        : []),
      ...(sports.length > 1
        ? sports.map((sport) => ({
            key: `sport:${sport}`,
            icon: sportIcon(sport),
            name: sportName(sport, t),
            filter: sport
          }))
        : []),
      {
        key: "choose",
        icon: "tune",
        label: t("sports_choose"),
        act: () => this.dialogs.leagues(this.page)
      },
      ...(sports.length
        ? [
            {
              key: "tables",
              icon: "emoji_events",
              label: t("sports_tables"),
              act: () => this.dialogs.tables(this.page)
            }
          ]
        : []),
      {
        key: "links",
        icon: "link",
        label: t("sports_links"),
        act: () => this.dialogs.links(this.page)
      },
      {
        key: "refresh",
        icon: "refresh",
        label: t("sports_refresh"),
        act: () => this.core.refreshSports()
      }
    ];
  },

  /** Draws the lines around the chosen one; a long list of channels would be too much for an older TV at once. */
  draw() {
    const chosen = this.lines.find(({ key }) => key === this.at) || this.lines[0];
    const near = this.lines.filter((line) => Math.abs(line.top - chosen.top) < LINES_AROUND);
    const keys = new Set(near.map(({ key }) => key));
    [...this.drawn]
      .filter(([key]) => !keys.has(key))
      .forEach(([key, { node }]) => {
        node.remove();
        this.drawn.delete(key);
      });
    near.forEach((line) => {
      let part = this.drawn.get(line.key);
      if (!part) {
        part = { node: make(`sp-part sp-part-${line.kind}`), said: "" };
        part.node.dataset.line = line.key;
        this.drawn.set(line.key, part);
        this.track.append(part.node);
      }
      part.node.style.top = `calc(${line.top} * var(--cp))`;
      this[`draw_${line.kind}`](part, line);
    });
  },

  /** Whether [part] has to be drawn anew because [what] it says has changed. */
  changed(part, what) {
    const said = JSON.stringify(what);
    if (part.said === said) return false;
    part.said = said;
    part.node.textContent = "";
    return true;
  },

  draw_note(part, { text }) {
    if (this.changed(part, text)) part.node.textContent = text;
  },

  draw_empty(part) {
    const { t } = this.words;
    if (!this.changed(part, this.page.waiting)) return;
    if (this.page.waiting) part.node.append(make("sp-waiting"));
    else
      part.node.append(
        glyph("sports_soccer"),
        make("sp-empty-title", t("sports_empty_title")),
        make("sp-empty-body", t("sports_empty_body"))
      );
  },

  draw_chips(part) {
    const chips = this.chips();
    if (!this.changed(part, [this.filter, chips])) return;
    const row = make("sp-chips");
    part.node.append(make("sp-title", this.words.t("nav_sports")), row);
    chips.forEach((chip) => {
      const node = make(`sp-chip${chip.filter === this.filter ? " on" : ""}`);
      node.dataset.chip = chip.key;
      node.append(glyph(chip.icon));
      if (chip.label) node.append(make("", chip.label));
      if (chip.name) node.setAttribute("aria-label", chip.name);
      row.append(node);
    });
  },

  stateOf(card) {
    return {
      opening: this.page.opening != null && this.page.opening === card.event?.id,
      hideScores: this.page.hideScores
    };
  },

  draw_large(part) {
    const cards = this.page.featured;
    const at = Math.min(this.places.get("large") || 0, cards.length - 1);
    if (this.changed(part, [cards[at], at, cards.length, this.stateOf(cards[at])]))
      part.node.append(
        featuredCard(cards[at], at, cards.length, this.words, this.stateOf(cards[at]))
      );
  },

  draw_row(part, { key, row }) {
    const { t } = this.words;
    const games = row.key.startsWith("games:");
    const name =
      { live: t("sports_live"), soon: t("sports_soon") }[row.title] ||
      row.name ||
      t("sports_other");
    const note = t(
      row.title === "live" ? "sports_live_note" : games ? "sports_games_note" : "sports_from_links"
    );
    if (this.changed(part, [name, note])) {
      const head = make("sp-row-head");
      head.append(
        make(
          `sp-dot ${row.title === "live" ? "live" : games || row.title === "soon" ? "soon" : ""}`
        ),
        make("sp-row-name", titleCase(name, this.words.locale)),
        make("sp-row-note", note)
      );
      part.cards = make("sp-cards");
      part.node.append(head, part.cards);
      part.shown = new Map();
    }
    const chosen = Math.min(this.places.get(key) || 0, row.cards.length - 1);
    const [from, to] = cardsNear(chosen, row.cards.length, CARDS_ACROSS, CARDS_ACROSS * 2);
    const near = new Map(
      row.cards.slice(from, to + 1).map((card, at) => [card.id, { card, at: from + at }])
    );
    part.shown.forEach(({ node }, id) => {
      if (near.has(id)) return;
      node.remove();
      part.shown.delete(id);
    });
    near.forEach(({ card, at }, id) => {
      const said = JSON.stringify([card, this.stateOf(card)]);
      const old = part.shown.get(id);
      let node = old?.node;
      if (old?.said !== said) {
        node = sportsCard(card, this.words, this.stateOf(card));
        if (old) old.node.replaceWith(node);
        else part.cards.append(node);
        part.shown.set(id, { node, said });
      }
      node.style.left = `calc(${at * CARD_STEP} * var(--cp))`;
    });
    const most = Math.max(0, row.cards.length - CARDS_ACROSS);
    part.cards.style.transform = `translate3d(calc(${-Math.min(chosen, most) * CARD_STEP} * var(--cp)),0,0)`;
  },

  mark() {
    this.node.querySelectorAll(".sp-focus").forEach((node) => node.classList.remove("sp-focus"));
    this.track.style.transform = `translate3d(0,calc(${this.at === "menu" ? 0 : -scrollFor(this.lines, this.at, ROOM)} * var(--cp)),0)`;
    const line = this.lines.find(({ key }) => key === this.at);
    const part = line && this.drawn.get(line.key);
    if (!part) return;
    const place = this.places.get(line.key) || 0;
    if (line.kind === "chips") {
      const row = part.node.querySelector(".sp-chips");
      const node = row.children[Math.min(place, row.children.length - 1)];
      node.classList.add("sp-focus");
      const over =
        row.offsetLeft + node.offsetLeft + node.offsetWidth - this.node.offsetWidth * 0.95;
      row.style.transform = `translate3d(${-Math.max(0, over)}px,0,0)`;
      return;
    }
    const card = this.cardsOf(line)[Math.min(place, this.cardsOf(line).length - 1)];
    (line.kind === "large"
      ? part.node.firstElementChild
      : part.shown.get(card.id).node
    ).classList.add("sp-focus");
    this.core?.sportsFocus(line.kind === "large" ? LARGE + card.id : card.id);
  },

  go(at) {
    if (at === "menu") this.menu.focus();
    else this.menu.blur();
    this.at = at;
    if (!this.page) return;
    this.draw();
    this.mark();
  },

  step(direction, held) {
    const along = { left: -1, right: 1 }[direction];
    if (this.at === "menu") {
      if (along) this.menu.step(along);
      else if (direction === "down" && !held) this.go(this.page ? "chips" : "large");
      return;
    }
    if (!this.page) return !held && direction === "up" && this.go("menu");
    if (!along) {
      const next = lineAfter(this.lines, this.at, direction === "down" ? 1 : -1);
      if (next) this.go(next.key);
      else if (direction === "up" && !held) this.go("menu");
      return;
    }
    const line = this.lines.find(({ key }) => key === this.at);
    const place = this.places.get(line.key) || 0;
    if (line.kind === "chips")
      this.places.set("chips", Math.max(0, Math.min(this.chips().length - 1, place + along)));
    else this.places.set(line.key, cardAfter(place, this.cardsOf(line).length, along, { held }));
    this.go(line.key);
  },

  chosenCard() {
    const line = this.lines.find(({ key }) => key === this.at);
    return !line || line.kind === "chips"
      ? null
      : this.cardsOf(line)[this.places.get(line.key) || 0];
  },

  press() {
    if (this.at === "menu") {
      if (!openMenuPage(this.menu.focused, "sports")) this.go(this.page ? "chips" : "large");
      return;
    }
    if (!this.page) return;
    const card = this.chosenCard();
    if (card) {
      if (card.event) this.core.openEvent(card.event.id);
      else this.dialogs.card(card, this.page);
      return;
    }
    const chip = this.chips()[this.places.get("chips") || 0];
    if (chip.act) return chip.act();
    // A sport that is pressed again is let go.
    this.filter = chip.filter === this.filter ? "all" : chip.filter;
    this.follow();
  },

  play({ first, second, artwork }) {
    void Router.navigate("player", gameParams(first, { artwork: artwork || null, other: second }));
  },

  onKeyDown(event) {
    const direction = DIRECTIONS[event.keyCode];
    if (!direction && event.keyCode !== 13) return;
    event.preventDefault?.();
    if (this.dialogs?.open) return;
    this.stirred = true;
    if (direction) {
      this.release();
      return this.step(direction, Boolean(event.repeat));
    }
    if (event.repeat || this.pressed) return;
    this.pressed = true;
    const card = this.chosenCard();
    if (card) {
      this.holding = setTimeout(() => {
        this.release();
        this.dialogs.card(card, this.page, true);
      }, HOLD_MS);
    }
  },

  release() {
    clearTimeout(this.holding);
    this.pressed = false;
  },

  onKeyUp(event) {
    if (event.keyCode !== 13 || !this.pressed) return;
    this.release();
    this.press();
  },

  onPointerSurfaceActivate(target) {
    const word = target?.closest?.(".cp-menu-item");
    if (word) return openMenuPage(word.dataset.route, "sports");
    const line = this.lines.find(
      ({ key }) => key === target?.closest?.("[data-line]")?.dataset.line
    );
    if (!line?.stops) return false;
    if (line.kind === "chips") {
      const at = this.chips().findIndex(
        ({ key }) => key === target.closest(".sp-chip")?.dataset.chip
      );
      if (at < 0) return false;
      this.places.set("chips", at);
    } else if (line.kind === "row") {
      const at = line.row.cards.findIndex(
        ({ id }) => id === target.closest(".sp-card")?.dataset.card
      );
      if (at < 0) return false;
      this.places.set(line.key, at);
    }
    this.go(line.key);
    this.press();
    return true;
  },

  consumeBackRequest() {
    if (this.dialogs?.open) this.dialogs.close();
    else if (this.page?.pairing) this.core.pairEvent(null);
    else if (this.at === "menu") backFromMenu("sports");
    else this.go("menu");
    return true;
  },

  cleanup() {
    this.open = false;
    this.release();
    this.dialogs?.close();
    this.core?.sportsHidden();
    this.stopTelling?.();
    this.stopPlay?.();
    this.stopTelling = this.stopPlay = null;
    this.menu?.stop();
    this.node?.remove();
    if (this.container) this.container.style.display = "none";
  }
};
