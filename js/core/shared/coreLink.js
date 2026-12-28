/**
 * The page's side of the shared code. It runs on a thread of its own (coreHost.js), so everything asked of it is a
 * promise; only a listener's way to stop is there at once. Where a browser allows no thread, it runs on the page's.
 */
import { coreHost, isEnglish, makeCore } from "./coreHost.js";
import { loadScript, openThread } from "./coreThread.js";
import { SAY_EVERY_MS, standOf } from "./partyMirror.js";

/** What is told again and again. The call gives back a way to stop. */
const LISTENING = new Set([
  "aniList", "forYou", "kidsNeedKey", "onParty", "onPartyFriends", "onPartyTitle", "onSportsPlay", "rowChanges", "rows", "scoutPage", "scoutSettings", "sportsInMenu", "sportsPage", "thumb"
]);

const portOf = (worker) => ({
  say: (message) => worker.postMessage(message),
  listen: (hear) => {
    worker.onmessage = ({ data }) => hear(data);
    worker.onerror = (event) => console.error("The shared code's thread:", event.message);
  }
});

async function onThePage(language) {
  await Promise.all(["core", "data", ...(isEnglish(language) ? [] : ["texts"])].map(loadScript));
  let hear = () => {};
  const later = (act) => (message) => void Promise.resolve().then(() => act(message));
  return { say: later(coreHost(later((message) => hear(message)), makeCore)), listen: (act) => (hear = act) };
}

async function openPort(language) {
  const worker = await (globalThis.__curtainThread || openThread());
  delete globalThis.__curtainThread;
  return worker ? portOf(worker) : onThePage(language);
}

const wrong = ({ message, name, code }) => Object.assign(new Error(message), { name }, code === undefined ? null : { code });

/** The running shared code behind [port], once it has started. */
export function connect(port, { ask, changed, ...options }) {
  let last = 0;
  const calls = new Map();
  const listeners = new Map();
  let party = null;

  /** Where the open player stands goes in front of anything about the party. */
  const sayStand = () => party && port.say({ stand: standOf(party.player, party.done) });
  function leavePlayer() {
    clearInterval(party?.timer);
    party = null;
  }
  function takePlayer(player, id) {
    leavePlayer();
    party = { player, id, done: 0, timer: setInterval(sayStand, SAY_EVERY_MS) };
    return standOf(player, 0);
  }

  function call(name, args) {
    const id = (last += 1);
    if (LISTENING.has(name)) {
      const told = [];
      const sent = args.map((arg, at) => {
        if (typeof arg !== "function") return arg;
        const listener = `${id}.${at}`;
        listeners.set(listener, arg);
        told.push(listener);
        return { listener };
      });
      port.say({ call: id, name, args: sent });
      return () => {
        if (!told.some((listener) => listeners.delete(listener))) return;
        told.forEach((listener) => listeners.delete(listener));
        port.say({ stop: id });
      };
    }
    let given = args;
    if (name === "partyPlayer") given = [takePlayer(args[0], id), args[1]];
    else if (name === "partyPlayerGone") leavePlayer();
    else if (name.toLowerCase().includes("party")) sayStand();
    const answer = new Promise((resolve, reject) => {
      calls.set(id, { resolve, reject });
      port.say({ call: id, name, args: given });
    });
    // Much is only told to it; nobody waits for the answer then.
    answer.catch(() => {});
    return answer;
  }

  async function answerTo(id, args) {
    try {
      port.say({ answer: id, value: await ask(...args) });
    } catch (error) {
      port.say({ answer: id, problem: { message: String(error?.message || error), name: error?.name || "Error" } });
    }
  }

  const core = new Proxy(
    {},
    {
      // What is awaited is asked whether it is a promise.
      get: (_, name) => (typeof name !== "string" || name === "then" ? undefined : (...args) => call(name, args))
    }
  );

  return new Promise((resolve, reject) => {
    port.listen((message) => {
      if (message.tell) listeners.get(message.tell)?.(...message.args);
      else if (message.call) {
        const waiting = calls.get(message.call);
        calls.delete(message.call);
        if (message.problem) waiting?.reject(wrong(message.problem));
        else waiting?.resolve(message.value);
      } else if (message.ask) void answerTo(message.ask, message.args);
      else if (message.changed) changed(...message.changed);
      else if (message.order) {
        if (party?.id !== message.of) return;
        party.done = message.order;
        party.player[message.act](message.value);
        sayStand();
      } else if (message.started) resolve(core);
      else if (message.failed) reject(wrong(message.failed));
    });
    port.say({ start: options });
  });
}

export const openCore = async (options) => connect(await openPort(options.language), options);
