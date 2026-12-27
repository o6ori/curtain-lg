/** The menu's last page, as MoreSettingsContent.kt has it. Back from one of its pages lands on its row again. */
import { I18n } from "../../../i18n/index.js";
import {
  getSettingsSection,
  isBehindMore,
  PAGES_BEHIND_MORE,
  SECTION_ICONS
} from "./settingsScreenHelpers-03-clamp-subtitle-text-opacity.js";

const t = (key) => I18n.t(key, {});

export function renderMoreSection() {
  const rows = PAGES_BEHIND_MORE.map(({ id, labelKey, moreKey }) => {
    this.actionMap.set(`more:${id}`, () => this.setActiveSection(id));
    return this.renderActionRow({ focusKey: `more:${id}`, title: t(labelKey), subtitle: t(moreKey), leadingIcon: SECTION_ICONS[id] });
  });
  return `
      ${this.renderSectionHeader(getSettingsSection("more"))}
      <div class="settings-group-card settings-group-card-fill">
        <div class="settings-stack">${rows.join("")}</div>
      </div>
    `;
}

/** False when the open page is not one of them, or the remote is already in the menu. */
export function backToMore() {
  if (this.focusZone !== "content" || !isBehindMore(this.activeSection)) return false;
  const row = `more:${this.activeSection}`;
  this.setActiveSection("more");
  this.contentFocusKey = row;
  return true;
}
