/** The sleep timer in the open player (PlayerRuntimeControllerSleepTimer.kt and SleepTimerPanel.kt). */
import { CurtainParty } from "../../../core/party/curtainParty.js";
import { PlayerController } from "../../../core/player/playerController.js";
import { SLEEP_CHOICES, SleepTimer, minutesLeft } from "../../../core/player/sleepTimer.js";
import { I18n } from "../../../i18n/index.js";
import { SetupPage } from "../setup/setupPage.js";

const LOOK_MS = 500;
const t = (key, params) => I18n.t(key, params || {});
const choiceWords = (choice) => (choice === "off" ? t("sleep_timer_off") : choice === "end" ? t("sleep_timer_end") : t("sleep_timer_minutes", [choice]));

export function createPlayerSleepMethods() {
  return {
    bindSleepTimer() {
      this.unbindSleepTimer();
      SleepTimer.onPlayerOpened();
      const root = this.uiRefs?.root;
      if (root && !root.querySelector("#playerSleepPanel")) {
        root.insertAdjacentHTML("beforeend", '<div id="playerSleepPill" class="pa-pill sl-pill hidden" aria-live="polite"></div><div id="playerSleepPanel" class="sl-panel hidden"></div>');
      }
      this.sleepWatch = setInterval(() => this.followSleepTimer(), LOOK_MS);
      this.followSleepTimer();
    },
    unbindSleepTimer() {
      clearInterval(this.sleepWatch);
      this.sleepWatch = null;
      this.sleepWarning = null;
      this.closeSleepPanel();
    },
    followSleepTimer() {
      const { name, secondsLeft } = SleepTimer.phase();
      if (name === "due") return this.stopForSleep();
      this.showSleepWarning(name === "warning" ? secondsLeft : null);
    },
    showSleepWarning(seconds) {
      if (this.sleepWarning === seconds) return;
      this.sleepWarning = seconds;
      const pill = this.uiRefs?.root?.querySelector("#playerSleepPill");
      if (!pill) return;
      pill.textContent = seconds === null ? "" : t("sleep_timer_warning", [seconds]);
      pill.classList.toggle("hidden", seconds === null);
    },
    /** OK while it counts down keeps the film going. */
    keepWatchingInsteadOfSleep() {
      if (SleepTimer.phase().name !== "warning") return false;
      SleepTimer.set("off");
      this.showSleepWarning(null);
      return true;
    },
    /** Leaves the player the way "Still watching?" does, so the spot is saved and the screen can go dark. */
    stopForSleep() {
      SleepTimer.set("off");
      this.showSleepWarning(null);
      this.closeSleepPanel();
      this.cancelNextEpisodeLaunch?.();
      if (CurtainParty.isActive()) void CurtainParty.leave();
      PlayerController.pause();
      this.paused = true;
      return this.navigateBackToStreamScreen({ forceDetail: true });
    },
    /** The video ended and the timer was set to stop there. True when it did. */
    stopAtEndForSleep() {
      if (!SleepTimer.stopsAtEnd()) return false;
      this.stopForSleep();
      return true;
    },

    toggleSleepPanel() {
      if (this.sleepPanelVisible) return this.closeSleepPanel();
      const panel = this.uiRefs?.root?.querySelector("#playerSleepPanel");
      if (!panel) return;
      this.sleepPanelVisible = true;
      this.sleepPage = new SetupPage();
      const chosen = SleepTimer.choice();
      const { secondsLeft } = SleepTimer.phase();
      // A live stream has no end to stop at.
      const offered = SLEEP_CHOICES.filter((choice) => choice !== "end" || !this.isLivePlayback?.());
      this.sleepPage.show({
        lines: [{ text: t("sleep_timer_title"), kind: "title" }],
        choices: offered.map((choice) => ({
          key: choice,
          label: choiceWords(choice),
          note: choice !== chosen ? null : secondsLeft ? `✓ ${t("sleep_timer_left", [minutesLeft(secondsLeft)])}` : "✓",
          act: () => {
            SleepTimer.set(choice);
            this.closeSleepPanel();
            this.showSleepWarning(null);
          }
        }))
      });
      this.sleepPage.at = Math.max(0, offered.indexOf(chosen));
      this.sleepPage.mark();
      panel.textContent = "";
      panel.append(this.sleepPage.node);
      panel.classList.remove("hidden");
      this.setControlsVisible?.(false);
    },
    closeSleepPanel() {
      if (!this.sleepPanelVisible) return;
      this.sleepPanelVisible = false;
      this.sleepPage = null;
      const panel = this.uiRefs?.root?.querySelector("#playerSleepPanel");
      if (!panel) return;
      panel.classList.add("hidden");
      panel.textContent = "";
    },
    handleSleepPanelKey(event) {
      if (![13, 37, 38, 39, 40].includes(event?.keyCode)) return false;
      this.sleepPage.onKeyDown(event);
      return true;
    },
    pressSleepPanel(target) {
      return Boolean(this.sleepPanelVisible && this.sleepPage.onPointerSurfaceActivate(target));
    }
  };
}
