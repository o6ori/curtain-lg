import { hasMarkedFirstHomePaint, onFirstHomePaint } from "../core/diagnostics/bootTiming.js";
import { whenCalm } from "./whenCalm.js";

// When the session never reaches Home (profile picker, sign-in, a non-Home
// experience route) the deferred work still has to run; this bounds the wait.
const DEFAULT_FALLBACK_MS = 2500;

// Somebody who starts browsing at once does so undisturbed, but not for ever.
const LONGEST_CALM_WAIT_MS = 6000;

// Runs startup work that is not needed for the first Home paint once that
// paint has happened, or after `fallbackMs`, whichever comes first. The task
// runs by itself between two presses, so neither that frame nor a glide is extended.
export function runAfterFirstHomePaint(task, { fallbackMs = DEFAULT_FALLBACK_MS } = {}) {
  if (typeof task !== "function") {
    return;
  }
  let done = false;
  let timer = null;
  let unsubscribe = () => {};
  const run = () => {
    if (done) {
      return;
    }
    done = true;
    unsubscribe();
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    whenCalm(task, { within: LONGEST_CALM_WAIT_MS });
  };
  if (hasMarkedFirstHomePaint()) {
    run();
    return;
  }
  timer = setTimeout(run, Math.max(0, Number(fallbackMs) || 0));
  unsubscribe = onFirstHomePaint(run);
}
