import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { sharedAsk } from "./sharedAsk.js";
import { manifestOf, progressOf, streamOf } from "./sharedShapes.js";
import { openSharedShelf } from "./sharedShelf.js";
import { tvFacts } from "./tvFacts.js";

test("the shelf still works without a database, and gives nothing back", async () => {
  const shelf = await openSharedShelf({
    open() {
      throw new Error("no");
    }
  });
  assert.deepEqual(shelf.saved, {});
  shelf.changed("a", "1");
  await shelf.flush();
});

test("asking the network: answers, endless streams, time limits", async (t) => {
  const server = createServer((request, response) => {
    if (request.url === "/slow") return;
    if (request.url === "/endless") {
      response.writeHead(200, { "Content-Type": "video/mp2t" });
      const timer = setInterval(() => response.write("x".repeat(20_000)), 5);
      response.on("close", () => clearInterval(timer));
      return;
    }
    let body = "";
    request.on("data", (part) => (body += part));
    request.on("end", () => response.writeHead(404, { "X-Seen": request.headers["content-type"] || "none" }).end(request.method + body));
  });
  await new Promise((resolve) => server.listen(0, resolve));
  t.after(() => server.closeAllConnections() || server.close());
  const at = `http://127.0.0.1:${server.address().port}`;
  const answer = await sharedAsk("POST", `${at}/a`, {}, "application/json", "{}", 5000);
  assert.deepEqual([answer.status, answer.text, answer.headers["x-seen"]], [404, "POST{}", "application/json"]);
  const endless = await sharedAsk("GET", `${at}/endless`, {}, null, null, 5000);
  assert.ok(endless.text.length >= 65536 && endless.text.length < 400_000);
  await assert.rejects(sharedAsk("GET", `${at}/slow`, {}, null, null, 100));
});

test("the page's shapes become the Fire TV app's", () => {
  const manifest = manifestOf({ id: "x", name: "X", rawTypes: ["movie"], catalogs: [{ id: "top", apiType: "movie", name: "Top", extra: [{ name: "skip", isRequired: false }] }] });
  assert.equal(manifest.catalogs[0].type, "movie");
  assert.equal(manifest.catalogs[0].extra[0].options, null);
  const progress = progressOf({ contentId: "tt1", title: "A", positionMs: 5.7, durationMs: "10", updatedAt: 3, season: "1" });
  assert.deepEqual([progress.name, progress.position, progress.duration, progress.season, progress.videoId], ["A", 5, 10, 1, "tt1"]);
  const stream = streamOf({ addonName: "a", name: "n", raw: { title: "file.mkv", infoHash: "abc", behaviorHints: { videoSize: "12" } }, behaviorHints: {} });
  assert.deepEqual([stream.title, stream.infoHash], ["file.mkv", "abc"]);
});

test("the TV is described from what webOS and the engine say", () => {
  const facts = tvFacts({ uhd: "true", dolbyVision: "false" }, (type) => (type.includes("hvc1") ? "probably" : ""));
  assert.deepEqual([facts.hdr10, facts.dolbyVision, facts.codecs.HEVC, facts.codecs.AV1], [true, false, "PLAYS", "NOT_CHECKED"]);
  assert.equal(tvFacts({}).hdr10, false);
});
