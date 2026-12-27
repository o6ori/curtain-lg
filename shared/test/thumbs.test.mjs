import test from "node:test";
import assert from "node:assert/strict";
import { start, until } from "./start.mjs";

test("a thumb is told, kept, and taken back", async () => {
  const { core, kept } = start();
  const told = [];
  const stop = core.thumb("tt301", (now) => told.push(now));
  await until(() => told.length === 1);
  assert.deepEqual({ ...told[0] }, { shown: true, thumb: null });
  await core.giveThumb("tt301", "movie", "Harbor Lights", null, "LOVE");
  await until(() => told.length === 2);
  assert.equal(told[1].thumb, "LOVE");
  await until(() => Object.values(kept).some((text) => text.includes("tt301")));

  const again = start({ saved: kept });
  const later = [];
  again.core.thumb("tt301", (now) => later.push(now.thumb));
  await until(() => later.includes("LOVE"));

  await core.giveThumb("tt301", "movie", "Harbor Lights", null, null);
  await until(() => told.length === 3);
  assert.equal(told[2].thumb, null);
  stop();
  await core.giveThumb("tt301", "movie", "Harbor Lights", null, "LIKE");
  assert.equal(told.length, 3);
});
