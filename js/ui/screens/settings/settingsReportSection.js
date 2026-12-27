/** Reporting a problem without anywhere to send it: the phone shows the report, and the person passes it on. */
import { resolveCurrentDeviceMetadata } from "../../../core/auth/deviceSessionRegistration.js";
import { getConsoleDebugEvents } from "../../../core/diagnostics/consoleDebugBuffer.js";
import { problemReport } from "../../../core/diagnostics/problemReport.js";
import { I18n } from "../../../i18n/index.js";
import { openPhoneConfig } from "./phoneConfigSession.js";
import { buildReportPage } from "./phonePages/reportPage.js";
import { CURRENT_APP_VERSION } from "./settingsScreenHelpers-01-settings-ui-state-key.js";
import { getSettingsSection } from "./settingsScreenHelpers-03-clamp-subtitle-text-opacity.js";

const t = (key) => I18n.t(key, {});

export function renderReportSection() {
  this.actionMap.set("report:phone", async () => {
    const { deviceName, platform } = await resolveCurrentDeviceMetadata().catch(() => ({ deviceName: "LG TV", platform: "" }));
    const events = getConsoleDebugEvents();
    const report = problemReport({ version: CURRENT_APP_VERSION, tv: `${deviceName} ${platform}`, events });
    await openPhoneConfig(this, {
      buildPage: buildReportPage,
      extra: { report: events.length ? report : `${report}${t("lg_report_nothing")}` },
      title: t("report_panel_title"),
      instruction: t("report_local_sub"),
      returnFocusKey: "report:phone",
      handle: async () => ({ status: 404, json: {} })
    });
  });
  return `
      ${this.renderSectionHeader(getSettingsSection("report"))}
      <div class="settings-group-card">
        <div class="settings-stack">
          ${this.renderActionRow({ focusKey: "report:phone", title: t("report_local_title"), subtitle: t("report_local_sub"), leadingIcon: "phone_android" })}
        </div>
      </div>
    `;
}
