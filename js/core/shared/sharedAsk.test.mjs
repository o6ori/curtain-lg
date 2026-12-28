import assert from "node:assert/strict";
import test from "node:test";

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document ||= { visibilityState: "visible", addEventListener() {}, getElementById: () => null };
const { sharedAsk } = await import("./sharedAsk.js");
const { PluginServiceClient } = await import("../../platform/pluginServiceClient.js");

test("what holds a cookie, and Deepbrid, is asked by the helper service, and everything else by the page", async () => {
  const helped = [];
  PluginServiceClient.fetch = async (request) => (helped.push(request), { status: 200, headers: { "set-cookie": "a=1" }, body: "{}", url: "https://cdn.example/led" });
  globalThis.fetch = async (url) => ({ status: 200, url, headers: new Headers({ "content-type": "application/json" }), text: async () => "page" });
  assert.deepEqual(await sharedAsk("GET", "https://files.example/1", { Cookie: "a=1" }), { status: 200, headers: { "set-cookie": "a=1" }, text: "{}", url: "https://cdn.example/led" });
  await sharedAsk("POST", "https://www.deepbrid.com/api/v1/torrents/add", { Authorization: "Bearer k" }, "application/x-www-form-urlencoded", "magnet=x");
  assert.deepEqual(helped[1].headers, { Authorization: "Bearer k", "Content-Type": "application/x-www-form-urlencoded" });
  assert.equal(helped[1].body, "magnet=x");
  assert.equal((await sharedAsk("GET", "https://api.example/x", {})).text, "page");
  assert.equal(helped.length, 2);
  PluginServiceClient.fetch = async () => ({ status: 0, headers: {}, body: "" });
  await assert.rejects(sharedAsk("GET", "https://linksnappy.com/api/x", {}));
});
