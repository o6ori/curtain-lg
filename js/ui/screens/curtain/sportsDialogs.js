/** The questions of the Sports page: a game, the leagues, the tables and the links. */
import { NuvioDialog } from "../../components/nuvioDialog.js";
import { make } from "./sportsCards.js";
import { gameLine } from "./sportsWords.js";

const TABLE_STEP = 3;
const LEAGUES_ACROSS = 3;

/** One at a time. [closed] is told when none is open any more. */
export class SportsDialogs {
  constructor({ words, core, addFromPhone, watch, pair }) {
    Object.assign(this, { words, core, addFromPhone, watch, pair });
  }

  get open() {
    return Boolean(this.dialog);
  }

  close() {
    this.dialog?.destroy();
    this.dialog = null;
  }

  show(options) {
    this.close();
    const dialog = new NuvioDialog({
      onDismiss: () => this.dialog === dialog && this.close(),
      ...options
    });
    this.dialog = dialog;
    dialog.mount(document.body);
    return dialog;
  }

  /** What can be done with a card. [held] says that the key that asked for it is still down. */
  card({ game, event }, page, held = false) {
    const { t } = this.words;
    const watch = event && {
      label: t("sports_watch"),
      key: "watch",
      onAction: () => (this.close(), this.watch(event))
    };
    const second = event && {
      label: t("sports_two_pick"),
      key: "pair",
      onAction: () => (this.close(), this.pair(event))
    };
    if (!game)
      return this.show({ title: event.title, suppressEnterUntilKeyUp: held, buttons: [watch, second] });
    // The American way round, whoever is named first on the card.
    const teams = game.sport === "football" ? [...game.sides].reverse() : game.sides;
    this.show({
      suppressEnterUntilKeyUp: held,
      title: t("sports_game_title", [teams[0].name, teams[1].name]),
      subtitle: event ? gameLine(game, this.words, page.hideScores) : t("sports_no_link"),
      buttons: [
        ...(watch ? [watch, second] : []),
        ...teams.map((team) => ({
          label: t(team.followed ? "sports_unfollow" : "sports_follow", [team.name]),
          key: team.key,
          onAction: () => (this.close(), this.core.followTeam(team.key, !team.followed))
        })),
        {
          label: t("sports_table"),
          key: "table",
          onAction: () => this.table(page.leagues.find(({ id }) => id === game.competition))
        }
      ]
    });
  }

  leagues(page) {
    const { t } = this.words;
    if (!page.hasKey) {
      return this.show({
        title: t("sports_scores"),
        subtitle: t("sports_scores_no_key"),
        buttons: [
          {
            label: t("sports_add_key"),
            key: "add",
            onAction: () => (this.close(), this.addFromPhone())
          }
        ]
      });
    }
    const chosen = new Map(page.leagues.map(({ id, shown }) => [id, shown]));
    chosen.set("hide", page.hideScores);
    const toggle = (key, act) => () => {
      chosen.set(key, !chosen.get(key));
      dialog.setButtonSelected(key, chosen.get(key));
      act(chosen.get(key));
    };
    const dialog = this.show({
      title: t("sports_scores"),
      subtitle: t("sports_scores_body"),
      widthVw: 60,
      usePlatformDefaultWidth: false,
      panelClassName: "sp-leagues",
      onKey: ({ isUp, isDown }) => {
        if (isUp || isDown) dialog.moveFocus(isDown ? LEAGUES_ACROSS : -LEAGUES_ACROSS);
        return isUp || isDown;
      },
      buttons: [
        ...page.leagues.map(({ id, name, shown }) => ({
          label: name,
          key: id,
          selected: shown,
          onAction: toggle(id, (on) => this.core.showLeague(id, on))
        })),
        {
          label: t("sports_hide_scores"),
          key: "hide",
          selected: page.hideScores,
          onAction: toggle("hide", (on) => this.core.hideScores(on))
        }
      ]
    });
    return dialog;
  }

  tables(page) {
    const shown = new Set(
      page.rows.flatMap(({ cards }) => cards.map(({ game }) => game?.competition))
    );
    this.show({
      title: this.words.t("sports_tables"),
      buttons: page.leagues
        .filter(({ id }) => shown.has(id))
        .map((league) => ({
          label: league.name,
          key: league.id,
          onAction: () => this.table(league)
        }))
    });
  }

  async table(league) {
    const { t } = this.words;
    const list = make("sp-table");
    list.append(make("sp-table-note", "…"));
    const dialog = this.show({
      title: league.name,
      widthVw: 54,
      usePlatformDefaultWidth: false,
      content: list,
      onKey: ({ isUp, isDown }) => {
        if (!isUp && !isDown) return false;
        const line = list.firstElementChild?.offsetHeight || 40;
        list.scrollTop += (isDown ? 1 : -1) * line * TABLE_STEP;
        return true;
      }
    });
    const groups = await this.core.table(league.id).catch(() => null);
    if (this.dialog !== dialog) return;
    list.textContent = "";
    if (!groups?.length) return list.append(make("sp-table-note", t("sports_no_table")));
    groups.forEach(({ name, rows }) => {
      list.append(make("sp-table-group", name));
      rows.forEach(({ position, team, record, points }) => {
        const row = make("sp-table-row");
        row.append(
          make("sp-table-place", String(position)),
          make("sp-table-team", team),
          make("sp-table-record", record || ""),
          make("sp-table-points", points || "")
        );
        list.append(row);
      });
    });
  }

  links(page) {
    const { t } = this.words;
    this.show({
      title: t("sports_links"),
      subtitle: t("sports_links_body"),
      panelClassName: "sp-links",
      buttons: [
        { label: t("sports_add"), key: "add", onAction: () => (this.close(), this.addFromPhone()) },
        ...page.links.map((name, at) => ({
          label: `${t("sports_remove")}: ${name}`,
          key: `link:${at}`,
          onAction: () => (this.close(), this.core.removeSportsLink(at))
        }))
      ]
    });
  }
}
