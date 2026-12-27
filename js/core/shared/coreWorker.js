/** The thread of the shared code: assets/curtain/host.js. See coreHost.js. */
import "core-js/stable/global-this";
import "core-js/stable/array/flat";
import "core-js/stable/array/flat-map";
import "core-js/stable/object/from-entries";
import "core-js/stable/promise/all-settled";
import "core-js/stable/promise/finally";
import "core-js/stable/queue-microtask";
import "core-js/stable/string/match-all";
import { coreHost, isEnglish, makeCore } from "./coreHost.js";

/** Without a wait a browser still makes every chain of timers 4 ms long, and the shared code hands work on that way. */
function quickTimers() {
  const { setTimeout: slow, clearTimeout: slowStop } = self;
  const line = new Map();
  const { port1, port2 } = new MessageChannel();
  let last = 0;
  port1.onmessage = ({ data }) => {
    const act = line.get(data);
    line.delete(data);
    act?.();
  };
  self.setTimeout = (act, ms, ...args) => {
    if (ms > 0) return slow.call(self, act, ms, ...args);
    line.set((last -= 1), () => act(...args));
    port2.postMessage(last);
    return last;
  };
  self.clearTimeout = (id) => (id < 0 ? void line.delete(id) : slowStop.call(self, id));
}

quickTimers();
const waiting = [];
let hear = (message) => waiting.push(message);
self.onmessage = ({ data }) => hear(data);
self.postMessage({ here: true });

// Started from a text there is nothing to load: the scripts stand in front of this one.
const load = (name) => self.importScripts(`${name}.js`);
if (!globalThis.CurtainShared) ["core", "data"].forEach(load);

const host = coreHost((message) => self.postMessage(message), makeCore);
hear = (message) => {
  if (message.start && !isEnglish(message.start.language) && !globalThis.CurtainTexts) load("texts");
  host(message);
};
waiting.forEach(hear);
