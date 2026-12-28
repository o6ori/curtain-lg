/** The sleep timer (SleepTimer.kt of the Fire TV app). */
export const SLEEP_CHOICES = ["off", "15", "30", "45", "60", "90", "end"];
export const WARNING_SECONDS = 30;

export const minutesLeft = (seconds) => Math.floor((seconds + 59) / 60);

/** One timer for the whole app, so it runs on when the viewer moves to another film or episode. */
export function createSleepTimer(now = () => (globalThis.performance ? performance.now() : Date.now())) {
  let choice = "off";
  let endsAt = null;
  const timer = {
    choice: () => choice,
    stopsAtEnd: () => choice === "end",
    set(next) {
      choice = SLEEP_CHOICES.includes(next) ? next : "off";
      endsAt = Number(choice) > 0 ? now() + Number(choice) * 60000 : null;
    },
    /** name: idle (off, or waiting for the end of the video), running, warning or due. */
    phase() {
      if (endsAt === null) return { name: "idle", secondsLeft: null };
      const left = endsAt - now();
      if (left <= 0) return { name: "due", secondsLeft: 0 };
      const secondsLeft = Math.ceil(left / 1000);
      return { name: secondsLeft <= WARNING_SECONDS ? "warning" : "running", secondsLeft };
    },
    /** A timer that ran out while nothing played is over, and "end of this video" meant the video before. */
    onPlayerOpened() {
      if (timer.stopsAtEnd() || timer.phase().name === "due") timer.set("off");
    }
  };
  return timer;
}

export const SleepTimer = createSleepTimer();
