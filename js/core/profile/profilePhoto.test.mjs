import assert from "node:assert/strict";
import test from "node:test";
import { isProfilePhoto } from "./profilePhoto.js";

test("only a small JPEG or PNG made by the phone page counts as a photo", () => {
  assert.ok(isProfilePhoto("data:image/jpeg;base64,/9j/4AAQSkZJRg=="));
  assert.ok(isProfilePhoto("data:image/png;base64,iVBORw0KGgo="));
  for (const other of [null, "", "https://pictures.example/a.jpg", "data:image/svg+xml;base64,PHN2Zz4=", 'data:image/png;base64,AA"),url("x', `data:image/png;base64,${"A".repeat(600_000)}`]) assert.ok(!isProfilePhoto(other));
});
