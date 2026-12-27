/** The Watch party entry in Settings. */
import { AppScope } from "../../../core/appScope.js";
import { CurtainParty } from "../../../core/party/curtainParty.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";
import { statusLine } from "../party/partyWords.js";
import { SECTION_META } from "./settingsScreenHelpers-03-clamp-subtitle-text-opacity.js";

const t = (key) => I18n.t(key, {});

export const isWatchPartySectionVisible = () => AppScope.WATCH_PARTY;

export function renderWatchPartySection() {
  const party = CurtainParty.now();
  this.actionMap.set("watchParty:open", () => Router.navigate("watchParty"));
  const row = this.renderActionRow({
    focusKey: "watchParty:open",
    title: t("party_title"),
    subtitle: party.active ? statusLine(party) : t("party_settings_row_subtitle"),
    value: party.active ? party.code : "",
    leadingIcon: "groups"
  });
  return `
      ${this.renderSectionHeader(SECTION_META.find((item) => item.id === "watchParty"))}
      <div class="settings-group-card">
        <div class="settings-stack">${row}</div>
      </div>
    `;
}
