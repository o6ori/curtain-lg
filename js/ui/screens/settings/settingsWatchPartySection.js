/** The Watch party row of Content & discovery. */
import { AppScope } from "../../../core/appScope.js";
import { CurtainParty } from "../../../core/party/curtainParty.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";
import { statusLine } from "../party/partyWords.js";

const t = (key) => I18n.t(key, {});

export function renderWatchPartyRow() {
  if (!AppScope.WATCH_PARTY) return "";
  const party = CurtainParty.now();
  this.actionMap.set("watchParty:open", () => Router.navigate("watchParty"));
  return this.renderActionRow({
    focusKey: "watchParty:open",
    title: t("party_title"),
    subtitle: party.active ? statusLine(party) : t("party_settings_row_subtitle"),
    value: party.active ? party.code : "",
    leadingIcon: "groups"
  });
}
