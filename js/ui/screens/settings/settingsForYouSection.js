/** What the profile chose for its picks: the part of ScoutSettingsContent.kt that this app has pages for. */
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { I18n } from "../../../i18n/index.js";
import { ForYouMenu } from "../curtain/forYouMenu.js";
import { getSettingsSection } from "./settingsScreenHelpers-03-clamp-subtitle-text-opacity.js";

const t = (key) => I18n.t(key, {});
const SECTION = "forYou";
let settings = null;
let choices = { genres: [], languages: [] };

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
  settings = null;
}

const change = async (name, value) => (await SharedCore.ready()).changeScout(name, value);

export function renderForYouSection() {
  const header = this.renderSectionHeader(getSettingsSection(SECTION));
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
    top,
    group("scout_settings_on_home", [
      toggle("pickedRow", "scout_row_picked", "scout_row_picked_sub"),
      toggle("genreRows", "scout_row_genre", "scout_row_genre_sub"),
      toggle("becauseRow", "scout_row_because", "scout_row_because_sub"),
      toggle("gemsRow", "scout_row_gems", "scout_row_gems_sub"),
      toggle("tilesRow", "scout_row_tiles", "scout_row_tiles_sub")
    ]),
    group("scout_settings_tune", [
      leaveOut("leaveOutGenres", "scout_leave_out", choices.genres, Number),
      leaveOut("leaveOutLanguages", "scout_leave_out_languages", choices.languages, String),
      this.renderActionRow({ focusKey: "forYou:art", title: t("scout_art_source"), subtitle: t("scout_art_source_sub"), value: t(settings.addonArtwork ? "scout_art_addons" : "scout_art_tmdb") })
    ]),
    group("scout_settings_ratings", [toggle("ratingsEnabled", "scout_ratings_enabled", "lg_ratings_sub")])
  ].join("");
}
