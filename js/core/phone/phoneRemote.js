/**
 * The phone as a remote (PhoneRemote.kt on the Fire TV). The helper listens only while the code is on the TV or a phone
 * is paired, and only while the app is in front. A pairing ends after 12 hours, with [disconnect], or with the app.
 */
import { I18n } from "../../i18n/index.js";
import { phoneToken, startPhoneSession } from "./phoneSession.js";
import { readRemoteCommand } from "./remoteCommands.js";
import { buildRemotePage } from "./remotePage.js";

const PAIRED_FOR_MS = 12 * 60 * 60 * 1000;
const RESTART_MS = 3000;

/** [target]: { press(key), playPause(), seekBy(seconds), search(words), open(title), titles() }, each but titles() says whether the TV took it. */
export function createPhoneRemote({ start = startPhoneSession, now = Date.now, page = () => buildRemotePage({ t: (key) => I18n.t(key), locale: I18n.getLocale?.() }) } = {}) {
  let target = null;
  let session = null;
  let starting = null;
  let token = "";
  let port;
  let pairedAt = 0;
  let codeShown = false;
  let inFront = true;
  let again = null;
  const watchers = new Set();
  const state = { paired: false, code: null, problem: null };

  const tell = (change) => {
    Object.assign(state, change);
    watchers.forEach((watcher) => watcher(state));
  };
  const over = () => state.paired && !(now() >= pairedAt && now() - pairedAt < PAIRED_FOR_MS);
  const wanted = () => inFront && (codeShown || state.paired) && !over();

  const stop = () => {
    clearTimeout(again);
    const ended = session;
    session = null;
    void ended?.stop();
  };
  const end = () => {
    token = "";
    pairedAt = 0;
    stop();
    tell({ paired: false, code: null });
  };

  async function handle({ method, path, body }) {
    if (over()) {
      // Not before this answer is out.
      setTimeout(() => over() && end());
      return { status: 403, json: {} };
    }
    // A phone with the right code was here.
    if (!state.paired) {
      pairedAt = now();
      tell({ paired: true });
    }
    if (method === "GET" && path === "/api/titles") return { json: { titles: target?.titles() || [] } };
    const command = method === "POST" && path === "/api/do" && readRemoteCommand(body);
    if (!command) return { status: 400, json: {} };
    if (command.do === "hello") return { json: { done: true } };
    if (!target) return { json: { done: false } };
    const run = {
      key: () => target.press(command.key),
      playPause: () => target.playPause(),
      seek: () => target.seekBy(command.seconds),
      text: () => target.search(command.value),
      open: () => {
        // Only what search shows: it already leaves out what this profile may not see.
        const title = target.titles().find((one) => one.id === command.id && one.type === command.type);
        return Boolean(title) && target.open(title);
      }
    };
    return { json: { done: Boolean(run[command.do]()) } };
  }

  /** Listens, unless it already does. The helper can go away by itself; then it is asked again after a moment. */
  function resume() {
    if (over()) end();
    if (session || starting || !wanted()) return;
    if (!token) token = phoneToken();
    const mine = token;
    let ended = false;
    starting = start({
      html: page(),
      kind: "remote",
      token: mine,
      at: port,
      handle,
      wanted: () => wanted() && token === mine,
      onEnd: () => {
        ended = true;
        if (session?.token !== mine) return;
        session = null;
        if (over()) return end();
        clearTimeout(again);
        if (wanted()) again = setTimeout(resume, RESTART_MS);
      }
    })
      .then(
        (made) => {
          if (ended || token !== mine || !wanted()) return void made.stop();
          session = { ...made, token: mine };
          port = made.port;
          tell({ code: { url: made.url, qr: made.qr }, problem: null });
        },
        (problem) => tell({ code: null, problem: problem?.reason || "port" })
      )
      .then(() => {
        starting = null;
        // Something may have changed while it was being started.
        if (!session && wanted() && !state.problem) resume();
      });
  }

  return {
    state: () => state,
    /** [watcher] hears of every change; gives back what ends that. */
    watch(watcher) {
      watchers.add(watcher);
      return () => watchers.delete(watcher);
    },
    setTarget(next) {
      target = next;
    },
    showCode() {
      codeShown = true;
      tell({ problem: null });
      resume();
    },
    hideCode() {
      codeShown = false;
      if (!state.paired) end();
    },
    /** The old code stops working at once. */
    disconnect() {
      end();
      resume();
    },
    appShown() {
      inFront = true;
      resume();
    },
    appHidden() {
      inFront = false;
      stop();
    }
  };
}

export const PhoneRemote = createPhoneRemote();
