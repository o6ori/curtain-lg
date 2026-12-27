/** Search over all settings, as SettingsSearchContent.kt has it. What can be found is read from the pages themselves. */
import { I18n } from "../../../i18n/index.js";
import { ScreenUtils } from "../../navigation/screen.js";
import { createDefaultExpandedState } from "./settingsScreenHelpers-10-create-default-expanded-state.js";
import { getSettingsSection, PAGES_BEHIND_MORE, SECTION_ICONS } from "./settingsScreenHelpers-03-clamp-subtitle-text-opacity.js";

const t = (key, params = {}) => I18n.t(key, params);
const SECTION = "search";
const FIELD = "search:field";
/** Pages that read something as soon as they are drawn: only the pages themselves are found, with these words. */
const READS_WHEN_DRAWN = {
  forYou: "suggestions recommendations genres languages",
  trakt: "trakt simkl anilist mdblist scrobble sync login",
  backup: "copy phone export import",
  account: "login sign in sync"
};
const PROVIDERS = ["hub", "tmdb", "mdblist", "animeskip", "debrid"];

export const plain = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u0640\u200b-\u200f\u2060\ufeff]/g, "")
    .toLowerCase()
    .replace(/ı/g, "i")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, " ")
    .trim();

const startsWord = (text, at) => at === 0 || text[at - 1].toLowerCase() === text[at - 1].toUpperCase();

function rank(item, word) {
  const title = plain(item.title);
  const at = title.indexOf(word);
  if (at === 0) return 0;
  if (at > 0) {
    for (let next = at; next >= 0; next = title.indexOf(word, next + 1)) if (startsWord(title, next)) return 1;
    return 2;
  }
  if (plain(item.words).includes(word)) return 3;
  if (plain(item.subtitle).includes(word)) return 4;
  return plain(item.path).includes(word) ? 5 : -1;
}

/** Every word has to be found somewhere. Names come before explanations and places. */
export function searchSettings(items, query) {
  const words = plain(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  return items
    .map((item) => ({ item, ranks: words.map((word) => rank(item, word)) }))
    .filter(({ ranks }) => !ranks.includes(-1))
    .map(({ item, ranks }) => ({ item, worst: Math.max(...ranks) }))
    .sort((one, other) => one.worst - other.worst || one.item.title.length - other.item.title.length)
    .map(({ item }) => item);
}

const allOpen = (section) => {
  const groups = createDefaultExpandedState(section);
  Object.keys(groups).forEach((group) => (groups[group] = true));
  return groups;
};

/** Draws every page out of sight and keeps its rows. */
function readPages(screen) {
  const kept = { actionMap: screen.actionMap, expandedSections: screen.expandedSections, integrationView: screen.integrationView };
  const pages = [...screen.visibleSections.filter(({ id }) => id !== SECTION && id !== "more"), ...PAGES_BEHIND_MORE];
  const items = [];
  const paper = document.implementation.createHTMLDocument("");
  const label = (id) => t(getSettingsSection(id).labelKey);
  const rowsOf = (section, integration) => {
    screen.integrationView = integration || "hub";
    const page = paper.createElement("div");
    page.innerHTML = screen.renderSection(getSettingsSection(section), screen.model);
    const text = (node, name) => node.querySelector(name)?.textContent.trim() || "";
    const provider = integration && integration !== "hub" ? text(page, ".settings-title") || text(page, ".settings-group-title") : "";
    page.querySelectorAll(".settings-action-row[data-focus-key]").forEach((row) => {
      const key = row.dataset.focusKey;
      if (row.classList.contains("settings-collapsible-trigger") || /:back$/.test(key)) return;
      const trigger = row.closest(".settings-collapsible")?.querySelector(".settings-collapsible-trigger");
      items.push({
        title: text(row, ".settings-row-title"),
        subtitle: text(row, ".settings-row-subtitle"),
        path: [label(section), provider || (trigger ? text(trigger, ".settings-row-title") : "")].filter(Boolean).join(" › "),
        section,
        integration,
        group: trigger?.dataset.focusKey.split(":toggle:")[1] || "",
        key
      });
    });
  };
  try {
    screen.expandedSections = { layout: allOpen("layout"), playback: allOpen("playback") };
    pages.forEach(({ id, subtitleKey, moreKey }) => {
      const words = READS_WHEN_DRAWN[id] || "";
      items.push({ title: label(id), subtitle: t(moreKey || subtitleKey), path: moreKey ? label("more") : t("nav_settings"), words, section: id });
      if (words) return;
      (id === "integration" ? PROVIDERS : [undefined]).forEach((integration) => {
        screen.actionMap = new Map();
        try {
          rowsOf(id, integration);
        } catch (error) {
          console.warn("A settings page could not be searched", id, error);
        }
      });
    });
  } finally {
    Object.assign(screen, kept);
  }
  return items.filter(({ title }) => title);
}

function open(screen, item) {
  screen.setActiveSection(item.section);
  screen.integrationView = item.integration || "hub";
  if (item.group) {
    screen.ensureExpandedState(item.section);
    screen.expandedSections[item.section][item.group] = true;
  }
  screen.contentFocusKey = item.key || null;
  screen.settingsSearchReturn = true;
}

/** Back from a setting that was found lands on its row in the results. */
export function backToSearch() {
  if (!this.settingsSearchReturn || this.focusZone !== "content" || this.activeSection === SECTION) return false;
  this.settingsSearchReturn = false;
  this.integrationView = "hub";
  this.setActiveSection(SECTION);
  this.contentFocusKey = this.settingsSearchRow || FIELD;
  return true;
}

function results(screen) {
  const query = screen.settingsSearchQuery || "";
  const { escapeMediaServerText: safe } = screen;
  if (!plain(query)) return `<p class="settings-search-note">${safe(t("settings_search_try"))}</p>`;
  if (!screen.settingsSearchItems) screen.settingsSearchItems = readPages(screen);
  const found = searchSettings(screen.settingsSearchItems, query);
  if (!found.length) {
    return `<div class="settings-search-none"><div class="settings-row-title">${safe(t("settings_search_none", [query.trim()]))}</div><p class="settings-search-note">${safe(t("settings_search_none_tip"))}</p></div>`;
  }
  const rows = found.map((item) => {
    const focusKey = `search:${item.section}:${item.integration || ""}:${item.key || ""}`;
    screen.actionMap.set(focusKey, () => {
      screen.settingsSearchRow = focusKey;
      open(screen, item);
    });
    return screen
      .renderActionRow({ focusKey, title: item.title, subtitle: item.subtitle, leadingIcon: SECTION_ICONS[item.section] })
      .replace(/(<\/span>\s*)(?=<span class="settings-row-tail">)/, `<span class="settings-row-path">${safe(item.path)}</span>$1`);
  });
  return `<div class="settings-stack">${rows.join("")}</div><p class="settings-search-note is-count">${safe(t("settings_search_results", [found.length]))}</p>`;
}

export function renderSearchSection() {
  // OK ends the typing and goes on to what was found, as on the search page.
  this.actionMap.set(FIELD, () => {
    const first = this.container?.querySelector("[data-settings-search-results] [data-focus-key]");
    if (first) this.contentFocusKey = first.dataset.focusKey;
  });
  const query = this.settingsSearchQuery || "";
  const words = this.escapeMediaServerText(t("settings_search_title"));
  return `
      ${this.renderSectionHeader(getSettingsSection(SECTION))}
      <input class="settings-search-field settings-content-focusable focusable" type="text" autocomplete="off" spellcheck="false"
             data-zone="content" data-focus-key="${FIELD}" data-settings-search aria-label="${words}" placeholder="${words}"
             value="${this.escapeMediaServerText(query)}">
      <div data-settings-search-results>${results(this)}</div>
    `;
}

/** Called after each drawing: typing only draws the results again, so the field keeps the keyboard. */
export function bindSearchField() {
  const field = this.container?.querySelector("[data-settings-search]");
  if (!field || field.settingsSearchBound) return;
  field.settingsSearchBound = true;
  field.addEventListener("input", () => {
    this.settingsSearchQuery = field.value;
    this.settingsSearchRow = null;
    this.container.querySelector("[data-settings-search-results]").innerHTML = results(this);
    ScreenUtils.indexFocusables(this.container);
  });
}

/** Left and Right move in the words while there are any on that side. */
export function staysInSearchField(code) {
  const field = document.activeElement;
  if ((code !== 37 && code !== 39) || !field?.matches?.("[data-settings-search]")) return false;
  return code === 37 ? field.selectionStart > 0 : true;
}
