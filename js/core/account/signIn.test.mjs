import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

const kept = new Map();
globalThis.localStorage = {
  get length() {
    return kept.size;
  },
  key: (index) => [...kept.keys()][index] ?? null,
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, value) => kept.set(key, String(value)),
  removeItem: (key) => kept.delete(key)
};
const { startSignIn } = await import("./signIn.js");
const { AccountLink } = await import("./accountLink.js");
const { clearTvIfAsked } = await import("./clearTv.js");
const { AuthManager } = await import("../auth/authManager.js");

const token = (account) => `h.${btoa(JSON.stringify({ sub: account, exp: Date.now() / 1000 + 3600 }))}.s`;
let status;
let account;
let calls;
let server;
beforeEach(async () => {
  await AuthManager.signOut();
  kept.clear();
  calls = [];
  status = "pending";
  account = "sam";
  server = 200;
  globalThis.fetch = async (url, { body, headers }) => {
    const name = url.split("/").pop();
    calls.push({ name, body: JSON.parse(body), headers });
    const answers = {
      start_tv_login_session: [{ code: "ABCD2345", web_url: "https://page.example/#ABCD2345", expires_at: new Date(Date.now() + 300000).toISOString(), poll_interval_seconds: 3 }],
      poll_tv_login_session: [{ status }],
      "tv-logins-exchange": { access_token: token(account), refresh_token: "r" }
    };
    return new Response(JSON.stringify(answers[name] || {}), { status: server });
  };
});

test("a code is shown until the phone is done, and the TV follows once", async () => {
  const attempt = await startSignIn();
  assert.equal(attempt.code, "ABCD2345");
  assert.equal(attempt.address, "o6ori.github.io/tv-streaming-app");
  assert.equal(await attempt.check(), "pending");
  status = "approved";
  assert.equal(await attempt.check(), "done");
  assert.equal(AuthManager.isAuthenticated, true);
  assert.equal(calls.every(({ headers }) => headers.apikey && !headers.Authorization), true);
  const [start, , , exchange] = calls;
  assert.equal(start.body.p_device_nonce, exchange.body.device_nonce);
});

test("a code that ran out asks for a new one", async () => {
  const attempt = await startSignIn();
  status = "expired";
  assert.equal(await attempt.check(), "expired");
});

test("only a server that can't be reached lets somebody in without", async () => {
  server = 503;
  await assert.rejects(startSignIn(), { outOfReach: true });
  server = 429;
  await assert.rejects(startSignIn(), { outOfReach: false });
  globalThis.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(startSignIn(), { outOfReach: true });
});

test("signing out keeps what is on the TV, and the same account goes on with it", async () => {
  kept.set("savedLibraryItems", "[1]");
  const signIn = async () => {
    status = "approved";
    return (await startSignIn({ startAgain: () => assert.fail("no fresh start") })).check();
  };
  await signIn();
  await AuthManager.signOut({ byPerson: true });
  assert.equal(AuthManager.signedOutByPerson, true);
  assert.equal(kept.get("savedLibraryItems"), "[1]");
  await signIn();
  assert.equal(AuthManager.signedOutByPerson, false);
  assert.equal(AuthManager.isAuthenticated, true);
});

test("another account starts fresh, after a copy of what was there", async () => {
  AccountLink.own("anna");
  kept.set("curtainTmdbKey", "anna's");
  kept.set("nuvio_web_installation_id", "tv");
  status = "approved";
  let again = 0;
  await (await startSignIn({ startAgain: () => (again += 1) })).check();
  assert.equal(again, 1);
  assert.equal(AuthManager.isAuthenticated, false);
  let copied = null;
  const cleared = await clearTvIfAsked(localStorage, null, async (about, storage) => (copied = { about, key: storage.getItem("curtainTmdbKey") }));
  assert.equal(cleared, true);
  assert.equal(copied.key, "anna's");
  assert.deepEqual([...kept.keys()].sort(), ["access_token", "nuvio_web_installation_id", "refresh_token"]);
  assert.equal(await clearTvIfAsked(localStorage, null), false);
});
