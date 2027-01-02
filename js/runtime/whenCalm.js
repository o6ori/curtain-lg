/** Work nobody waits for, one piece after the other, while the remote is still. */

const CALM_MS = 1200;
const LOOK_EVERY_MS = 200;

/** The show at the start (curtain-opening.js): what is done beneath it makes its lights jump. */
const showRuns = () => Boolean(globalThis.document?.getElementById?.("curtain-opening"));
/** It lasts about three seconds. Whatever happens to it, work with a limit is done in the end. */
const LONGEST_SHOW_MS = 8000;

const waiting = [];
let lastPress = 0;
let following = false;
let busy = false;

const now = () => Date.now();

function follow() {
  if (following) return;
  following = true;
  globalThis.addEventListener?.("keydown", () => (lastPress = now()), true);
}

const idle = (run) => (typeof globalThis.requestIdleCallback === "function" ? globalThis.requestIdleCallback(run, { timeout: 500 }) : setTimeout(run, 0));

function next() {
  if (busy || !waiting.length) return;
  busy = true;
  const look = () => {
    const [first] = waiting;
    if (showRuns() && now() < first.latest + LONGEST_SHOW_MS) return setTimeout(look, LOOK_EVERY_MS);
    if (now() - lastPress < CALM_MS && now() < first.latest) return setTimeout(look, LOOK_EVERY_MS);
    idle(async () => {
      waiting.shift();
      try {
        await first.task();
      } catch (error) {
        console.warn("Work put off until the remote was still failed", error);
      }
      busy = false;
      // A press that came in meanwhile is dealt with first.
      setTimeout(next, 0);
    });
  };
  look();
}

/** Runs [task] once no key was pressed for a moment and the show at the start is over, and after [within] milliseconds in any case. */
export function whenCalm(task, { within = Infinity } = {}) {
  follow();
  waiting.push({ task, latest: now() + within });
  next();
}
