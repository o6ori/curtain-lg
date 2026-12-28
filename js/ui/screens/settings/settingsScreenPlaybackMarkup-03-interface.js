import { AiLimit } from "../../../core/shared/aiLimit.js";
import { ContentWarnings } from "../../../core/warnings/contentWarnings.js";
import * as internals from "./settingsScreenContext.js";

/** The row is known at once and its value a moment later, when the shared code has said it. */
function renderAiLimitRow(screen) {
  const now = AiLimit.now();
  const { activeSection } = screen;
  void AiLimit.read().then(
    (changed) => changed && screen.isMounted && screen.activeSection === activeSection && !screen.optionDialog && screen.render({ refreshModel: false }),
    () => null
  );
  return screen.renderActionRow({
    focusKey: "playback:aiLimit",
    title: internals.t("ai_subs_limit_title"),
    subtitle: internals.t("lg_ai_limit_sub", [AiLimit.money(now?.spent || 0)]),
    value: now?.limit ? internals.t("ai_subs_limit_value", [AiLimit.money(now.limit)]) : internals.t("ai_subs_limit_none")
  });
}

export function renderPlaybackInterfaceBody(model) {
  const { t } = internals;
  return `
          <div class="settings-stack">
            ${this.renderToggleRow({ focusKey: "playback:loadingOverlay", title: t("playback_loading_overlay"), subtitle: t("playback_loading_overlay_sub"), checked: model.player.loadingOverlayEnabled !== false })}
            ${this.renderToggleRow({ focusKey: "playback:loadingStatus", title: t("playback_show_loading_status", {}, "Detailed loading status"), subtitle: t("playback_show_loading_status_sub", {}, "Show detailed player loading progress"), checked: model.player.showPlayerLoadingStatus !== false })}
            ${this.renderToggleRow({ focusKey: "playback:moreButtons", title: t("playback_more_buttons", {}, "More player buttons"), subtitle: t("playback_more_buttons_sub", {}, "Adds speed, picture shape and stream details to the player."), checked: Boolean(model.player.morePlayerButtonsEnabled) })}
            ${this.renderToggleRow({
              focusKey: "playback:osdClock",
              title: t("playback_osd_clock", {}, "OSD Clock"),
              subtitle: t("playback_show_clock_sub", {}, "Show current time and end time while controls are visible."),
              checked: Boolean(model.player.osdClockEnabled)
            })}
            ${this.renderToggleRow({ focusKey: "playback:parentalGuide", title: t("playback_parental_guide"), subtitle: t("playback_parental_guide_sub"), checked: model.player.parentalGuideEnabled !== false })}
            ${this.renderActionRow({ focusKey: "playback:contentWarnings", title: t("content_warnings_key_title"), subtitle: t("content_warnings_key_sub"), value: ContentWarnings.hasKey() ? "••••••" : t("mdblist_not_set") })}
            ${renderAiLimitRow(this)}
            ${this.renderToggleRow({
              focusKey: "playback:chapters",
              title: t("playback_exo_chapters_title", {}, "Show Chapters"),
              subtitle: t(
                "playback_exo_chapters_sub",
                {},
                "Read the chapters of MKV files to mark them on the progress bar and skip between them."
              ),
              checked: model.player.chaptersEnabled === true
            })}
            ${this.renderToggleRow({
              focusKey: "playback:chapterTitle",
              title: t("playback_chapter_title_title", {}, "Show Chapter Title"),
              subtitle: t("playback_chapter_title_sub", {}, "Show the name of the current chapter above the progress bar."),
              checked: model.player.chapterTitleEnabled !== false,
              disabled: model.player.chaptersEnabled !== true
            })}
          </div>
        `;
}
