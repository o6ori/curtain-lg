import assert from "node:assert/strict";
import test from "node:test";
import { problemReport, withoutPrivate } from "./problemReport.js";

test("keys, links, addresses and titles are left out", () => {
  const said = withoutPrivate(
    'Failed https://addon.example/abc123/manifest.json?key=1 for someone@mail.com at 192.168.1.20:8122 key a1b2c3d4e5f6a7b8c9d0e1f2 tt1234567:1:2 {"title":"Some Film"} via api.example.com/x magnet:?xt=urn:btih:abc'
  );
  for (const secret of ["example", "abc123", "someone", "192.168", "a1b2c3", "tt1234567", "Some Film", "btih"]) assert.ok(!said.includes(secret), `${secret} in ${said}`);
});

test("what went wrong stays readable", () => {
  assert.equal(withoutPrivate("TypeError: Failed to fetch at openPhoneConfiguration (retry 3)"), "TypeError: Failed to fetch at openPhoneConfiguration (retry 3)");
  const report = problemReport({ version: "0.2.2", tv: "OLED webOS 6", now: new Date(0), events: [{ isoTime: "2026-01-02T03:04:05.000Z", level: "warn", message: "No sound" }] });
  assert.equal(report, "Curtain for LG TVs 0.2.2\nOLED webOS 6\n1970-01-01T00:00:00.000Z\n\n03:04:05 warn No sound");
});
