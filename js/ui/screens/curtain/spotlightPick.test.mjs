import assert from "node:assert/strict";
import test from "node:test";
import { candidates, pick } from "./spotlightPick.js";

const title = (id, more) => ({ id, type: "movie", background: `https://pictures/${id}.jpg`, ...more });
const row = (key, ...items) => ({ key, items });

test("half watched titles, tiles and far lists are left out, and nothing is there twice", () => {
  const rows = [
    row("continue_watching", title("a")),
    row("services", { id: "n", type: "folder" }),
    row("one", title("b"), title("c", { entry: {} })),
    row("empty"),
    ...["d", "e", "f", "far"].map((id) => row(id, title(id), title("b")))
  ];
  assert.deepEqual(candidates(rows).map((item) => item.id), ["b", "d", "e", "f"]);
});

test("only titles with a wide picture, and not one of another page", () => {
  const rows = [row("one", title("a", { background: "" }), title("b"), title("c"))];
  assert.equal(pick(rows, { taken: ["movie:b"] }).id, "c");
  assert.equal(pick([row("one", title("a", { background: "" }))]), null);
  assert.equal(pick([]), null);
});

test("seen ones only when there is nothing else", () => {
  const rows = [row("one", title("a"), title("b"))];
  assert.equal(pick(rows, { seen: (item) => item.id === "a", random: () => 0 }).id, "b");
  assert.equal(pick(rows, { seen: () => true, random: () => 0 }).id, "a");
});

test("lately shown ones wait, and come back the oldest first", () => {
  const rows = [row("one", title("a"), title("b"), title("c"))];
  assert.equal(pick(rows, { recent: ["movie:a", "movie:b"], random: () => 0.99 }).id, "c");
  assert.equal(pick(rows, { recent: ["movie:b", "movie:a", "movie:c", "movie:a"] }).id, "b");
});
