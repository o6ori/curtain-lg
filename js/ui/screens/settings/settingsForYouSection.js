/** What the profile chose for its picks: the part of ScoutSettingsContent.kt that this app has pages for. */
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";
import { ForYouMenu } from "../curtain/forYouMenu.js";
import { getSettingsSection } from "./settingsScreenHelpers-03-clamp-subtitle-text-opacity.js";

const t = (key) => I18n.t(key, {});
const SECTION = "forYou";
/** As last read, so that the remote finds its row again when a page opened from here closes. */
let settings = null;
let settingsOf = null;
let choices = { genres: [], languages: [] };
let hasAiKey = false;

/** Reads once, and draws the page again when there is something new to see. */
async function read(screen) {
  const core = await SharedCore.ready();
  const show = () => screen.isMounted && screen.activeSection === SECTION && !screen.optionDialog && void screen.render({ refreshModel: false });
  screen.stopForYouSettings?.();
  screen.stopForYouSettings = core.scoutSettings((next) => {
    settings = next;
    ForYouMenu.set(next.menuVisible);
    show();
  });
  hasAiKey = Boolean((await core.aiNow()).active);
  const found = await core.scoutChoices();
  const languages = found.languages.map(({ id, name }) => ({ id, label: name ? name.charAt(0).toLocaleUpperCase() + name.slice(1) : t("scout_language_indian") }));
  // Indian languages first, then the others by name.
  languages.splice(1, languages.length, ...languages.slice(1).sort((one, other) => one.label.localeCompare(other.label)));
  choices = { genres: found.genres.map(({ id, name }) => ({ id: String(id), label: name })), languages };
  show();
}

export function closeForYouSettings() {
  this.stopForYouSettings?.();
  this.stopForYouSettings = null;
}

const change = async (name, value) => (await SharedCore.ready()).changeScout(name, value);

export function renderForYouSection() {
  const header = this.renderSectionHeader(getSettingsSection(SECTION));
  const profile = ProfileManager.getActiveProfileId();
  if (settingsOf !== profile) settings = null;
  settingsOf = profile;
  if (!this.stopForYouSettings) {
    this.stopForYouSettings = () => {};
    void read(this).catch((error) => console.warn("For you settings could not be read", error));
  }
  const toggle = (name, title, subtitle, checked = settings[name]) => {
    const focusKey = `forYou:${name}`;
    this.actionMap.set(focusKey, async () => {
      if (settings) settings = { ...settings, [name]: !checked };
      await change(name, !checked);
    });
    return this.renderToggleRow({ focusKey, title: t(title), subtitle: t(subtitle), checked });
  };
  const leaveOut = (name, title, options, asId) => {
    const focusKey = `forYou:${name}`;
    const chosen = Array.from(settings[name], String);
    this.actionMap.set(focusKey, () =>
      this.openMultiChoiceDialog({
        title: t(title),
        options,
        selectedIds: chosen,
        returnFocusKey: focusKey,
        onToggle: async (ids) => {
          settings = { ...settings, [name]: ids.map(asId) };
          await change(name, settings[name]);
        }
      })
    );
    const names = options.filter(({ id }) => chosen.includes(id)).map(({ label }) => label);
    return this.renderActionRow({ focusKey, title: t(title), subtitle: t(`${title}_sub`), value: names.join(", ") || t("scout_leave_out_none"), disabled: !options.length });
  };
  const group = (title, rows) => `
      <div class="settings-group-card">
        ${title ? `<div class="settings-group-heading"><div class="settings-group-title">${t(title)}</div></div>` : ""}
        <div class="settings-stack">${rows.join("")}</div>
      </div>`;
  // Known before the rest is read, and the remote needs a row to stand on.
  const top = header + group("", [toggle("menuVisible", "scout_menu_visible", "scout_menu_visible_sub", ForYouMenu.shown())]);
  if (!settings) return top;

  this.actionMap.set("forYou:ask", () => Router.navigate("scout", { page: hasAiKey ? "ask" : "ai" }));
  this.actionMap.set("forYou:art", () =>
    this.openOptionDialog({
      title: t("scout_art_source"),
      subtitle: t("scout_art_dialog_sub"),
      options: ["tmdb", "addons"].map((id) => ({ id, label: t(`scout_art_${id}`), caption: t(`scout_art_${id}_desc`) })),
      selectedId: settings.addonArtwork ? "addons" : "tmdb",
      returnFocusKey: "forYou:art",
      onSelect: ({ id }) => change("addonArtwork", id === "addons")
    })
  );
  return [
    header +
      group("", [
        toggle("menuVisible", "scout_menu_visible", "scout_menu_visible_sub", ForYouMenu.shown()),
        toggle("countryShelf", "scout_country_setting", "lg_country_setting_sub")
      ]),
    group("scout_settings_on_home", [
      toggle("pickedRow", "scout_row_picked", "scout_row_picked_sub"),
      toggle("genreRows", "scout_row_genre", "scout_row_genre_sub"),
      toggle("becauseRow", "scout_row_because", "scout_row_because_sub"),
      toggle("gemsRow", "scout_row_gems", "scout_row_gems_sub"),
      toggle("tilesRow", "scout_row_tiles", "scout_row_tiles_sub"),
      toggle("mixesRow", "scout_row_mixes", "scout_row_mixes_sub")
    ]),
    group("scout_settings_tune", [
      leaveOut("leaveOutGenres", "scout_leave_out", choices.genres, Number),
      leaveOut("leaveOutLanguages", "scout_leave_out_languages", choices.languages, String),
      this.renderActionRow({ focusKey: "forYou:art", title: t("scout_art_source"), subtitle: t("scout_art_source_sub"), value: t(settings.addonArtwork ? "scout_art_addons" : "scout_art_tmdb") })
    ]),
    group("scout_question_title", [
      this.renderActionRow({
        focusKey: "forYou:ask",
        title: t(hasAiKey ? "scout_question_settings_change" : "lg_ai_add"),
        subtitle: t("scout_question_settings_sub"),
        value: t(hasAiKey ? "scout_question_settings_on" : "scout_question_settings_none")
      })
    ]),
    group("scout_settings_ratings", [toggle("ratingsEnabled", "scout_ratings_enabled", "lg_ratings_sub")])
  ].join("");
}
