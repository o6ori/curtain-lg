import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { createPhoneRemote } from "../js/core/phone/phoneRemote.js";
import { readRemoteCommand } from "../js/core/phone/remoteCommands.js";
import { buildRemotePage } from "../js/core/phone/remotePage.js";

const helper = createRequire(import.meta.url)("../services/phone-config.cjs");
const soon = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));

test("only known commands within their limits are taken", () => {
  assert.deepEqual(readRemoteCommand({ do: "text", value: " a\nb " }), { do: "text", value: "a b" });
  assert.deepEqual(readRemoteCommand({ do: "seek", seconds: -10 }), { do: "seek", seconds: -10 });
  assert.deepEqual(readRemoteCommand({ do: "key", key: "UP" }), { do: "key", key: "UP" });
  for (const bad of [null, "x", {}, { do: "text", value: "" }, { do: "text", value: "x".repeat(121) }, { do: "seek", seconds: 0 }, { do: "seek", seconds: 601 }, { do: "seek", seconds: "5" }, { do: "key", key: "toString" }, { do: "key", key: "HOME" }, { do: "open", type: "movie" }, { do: "settings" }])
    assert.equal(readRemoteCommand(bad), null, JSON.stringify(bad));
});

test("the page has its words, and its script reads", () => {
  const page = buildRemotePage({ t: (key) => `<${key}>`, locale: "en" });
  assert.ok(!page.includes("<remote_web_up>"));
  assert.doesNotThrow(() => new Function(`return async()=>{${page.match(/<script>([\s\S]*)<\/script>/)[1]}}`));
});

test("the helper hands a press on at once, drops a flood, and lives beside the page for setting up", async () => {
  const token = "ab".repeat(5);
  const setup = await helper.start({ token: "cd".repeat(5), html: "<head></head>" });
  const { port } = await helper.remote.start({ token, html: "<head></head>", kind: "remote" });
  try {
    assert.notEqual(port, setup.port);
    const send = (body) => fetch(`http://127.0.0.1:${port}/${token}/api/do`, { method: "POST", body });
    const waiting = helper.remote.next(token, 5000);
    const began = Date.now();
    const answer = send('{"do":"playPause"}');
    const { requests } = await waiting;
    assert.ok(Date.now() - began < 1000);
    assert.equal(requests.length, 1);
    helper.remote.respond(token, requests[0].id, 200, '{"done":true}');
    assert.deepEqual(await (await answer).json(), { done: true });
    assert.deepEqual(await helper.remote.next(token, 30), { requests: [] });
    assert.equal((await send("x".repeat(5000))).status, 413);
    const pump = setInterval(() => helper.remote.read(token).requests.forEach(({ id }) => helper.remote.respond(token, id, 200, '{"done":true}')), 2);
    let taken = 0;
    for (let i = 0; i < 30; i += 1) if ((await (await send("{}")).json()).done) taken += 1;
    clearInterval(pump);
    assert.equal(taken, 19);
    assert.equal(await helper.remote.next("0".repeat(10), 10), null);
  } finally {
    helper.stopAll();
    helper.remote.stopAll();
  }
});

/** A remote with a helper that is only pretended, and a clock of its own. */
function begin() {
  const clock = { now: 1000 };
  const pages = [];
  const did = [];
  const start = async (options) => {
    const page = { ...options, live: true, stop: () => ((page.live = false), options.onEnd()) };
    pages.push(page);
    return { url: `http://tv/${options.token}`, qr: "data:", port: 8142, stop: page.stop };
  };
  const remote = createPhoneRemote({ start, now: () => clock.now, page: () => "" });
  const shown = [{ id: "tt1", type: "movie", name: "One", year: "2001" }];
  remote.setTarget({
    press: (key) => did.push(key) > 0,
    playPause: () => false,
    seekBy: () => false,
    search: (words) => did.push(words) > 0,
    open: ({ id }) => did.push(id) > 0,
    titles: () => shown
  });
  const act = async (body) => (await pages[pages.length - 1].handle({ method: "POST", path: "/api/do", body })).json.done;
  return { clock, pages, did, remote, act, live: () => pages.filter((page) => page.live) };
}

test("without a phone nothing listens once the code is gone; with one it goes on", async () => {
  const { remote, live, act, did, pages } = begin();
  remote.showCode();
  await soon();
  assert.equal(live().length, 1);
  assert.ok(remote.state().code.url);
  remote.hideCode();
  assert.equal(live().length, 0);
  remote.showCode();
  await soon();
  assert.notEqual(pages[0].token, pages[1].token);
  await act({ do: "hello" });
  assert.equal(remote.state().paired, true);
  remote.hideCode();
  assert.equal(live().length, 1);
  assert.equal(await act({ do: "key", key: "LEFT" }), true);
  assert.equal(await act({ do: "playPause" }), false);
  assert.equal(await act({ do: "open", type: "movie", id: "tt1" }), true);
  assert.equal(await act({ do: "open", type: "movie", id: "tt2" }), false, "only what the search shows");
  assert.deepEqual(did, ["LEFT", "tt1"]);
});

test("behind another app it is quiet, and comes back with the same code", async () => {
  const { remote, live, act, pages } = begin();
  remote.showCode();
  await soon();
  await act({ do: "hello" });
  remote.hideCode();
  remote.appHidden();
  assert.equal(live().length, 0);
  remote.appShown();
  await soon();
  assert.equal(live().length, 1);
  assert.equal(pages[1].token, pages[0].token);
  assert.equal(pages[1].at, 8142);
});

test("it ends after 12 hours, and at once when phones are disconnected", async () => {
  const { remote, live, act, clock, pages } = begin();
  remote.showCode();
  await soon();
  await act({ do: "hello" });
  remote.disconnect();
  await soon();
  assert.equal(remote.state().paired, false);
  assert.equal(live().length, 1);
  assert.notEqual(pages[1].token, pages[0].token);
  await act({ do: "hello" });
  remote.hideCode();
  clock.now += 12 * 60 * 60 * 1000;
  assert.equal((await pages[1].handle({ method: "POST", path: "/api/do", body: { do: "hello" } })).status, 403);
  await soon();
  assert.equal(live().length, 0);
  assert.equal(remote.state().paired, false);
});
