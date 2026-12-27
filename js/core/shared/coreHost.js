/**
 * The shared code (shared/) behind a door made of messages, so that it can run beside the page and never holds a frame up.
 * coreLink.js is the page's side. Messages are handled in the order they were sent.
 *
 * In:  { start }, { call, name, args }, { stop }, { answer, value | problem }, { stand }
 * Out: { started } or { failed }, { call, value | problem }, { tell, args }, { changed }, { ask, args }, { order }
 */
import { partyMirror } from "./partyMirror.js";

const problemOf = (error) => ({ message: String(error?.message || error), name: error?.name || "Error", code: error?.code });

/** A Kotlin function without an answer gives back an object of its own that means nothing outside. */
function plain(value) {
  if (value === null || typeof value !== "object") return typeof value === "function" ? undefined : value;
  const kind = Object.getPrototypeOf(value);
  return Array.isArray(value) || kind === Object.prototype || kind === null ? value : undefined;
}

export function coreHost(post, make) {
  let core = null;
  let mirror = null;
  let asked = 0;
  const answers = new Map();
  const stops = new Map();

  const ask = (...args) =>
    new Promise((resolve, reject) => {
      answers.set((asked += 1), { resolve, reject });
      post({ ask: asked, args });
    });

  /** A listener arrives as { listener: number }. */
  const own = (arg) => (arg && typeof arg === "object" && arg.listener ? (...args) => post({ tell: arg.listener, args: args.map(plain) }) : arg);

  function call({ call: id, name, args }) {
    let given;
    try {
      if (name === "partyPlayer") {
        mirror = partyMirror(args[0], (order) => post({ ...order, of: id }));
        given = core.partyPlayer(mirror, args[1]);
      } else {
        given = core[name](...args.map(own));
      }
    } catch (error) {
      post({ call: id, problem: problemOf(error) });
      return;
    }
    if (typeof given === "function") {
      stops.set(id, given);
      return;
    }
    if (typeof given?.then !== "function") {
      post({ call: id, value: plain(given) });
      return;
    }
    given.then(
      (value) => post({ call: id, value: plain(value) }),
      (error) => post({ call: id, problem: problemOf(error) })
    );
  }

  return (message) => {
    if (message.name) call(message);
    else if (message.stand) mirror?.hear(message.stand);
    else if (message.stop) {
      stops.get(message.stop)?.();
      stops.delete(message.stop);
    } else if (message.answer) {
      const waiting = answers.get(message.answer);
      answers.delete(message.answer);
      if (message.problem) waiting?.reject(Object.assign(new Error(message.problem.message), { name: message.problem.name }));
      else waiting?.resolve(message.value);
    } else if (message.start) {
      try {
        core = make({ ...message.start, ask, changed: (name, text) => post({ changed: [name, text] }) });
        post({ started: true });
      } catch (error) {
        post({ failed: problemOf(error) });
      }
    }
  };
}

export const isEnglish = (language) => /^en\b/.test(language);

/** The shared code itself, out of the scripts in assets/curtain. */
export function makeCore(options) {
  const { texts, assets, pictures } = globalThis.CurtainData;
  const core = new globalThis.CurtainShared.CurtainCore({ ...options, texts: { ...(isEnglish(options.language) ? null : globalThis.CurtainTexts), ...texts }, assets, pictures });
  delete globalThis.CurtainData;
  delete globalThis.CurtainTexts;
  return core;
}
