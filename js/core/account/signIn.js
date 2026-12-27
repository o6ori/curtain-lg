/**
 * Signing in with the phone: this TV asks for a code, the person signs in on the page behind it, and this TV follows.
 * Nothing is typed on the TV.
 */
import { TV_LOGIN_WEB_BASE_URL } from "../../config.js";
import { ServerConfigurationStore } from "../../data/local/serverConfigurationStore.js";
import { AuthManager } from "../auth/authManager.js";
import { resolveCurrentDeviceMetadata } from "../auth/deviceSessionRegistration.js";
import { fetchSupabaseAuth } from "../auth/supabaseAuthFetch.js";
import { AccountLink } from "./accountLink.js";
import { askToClearTv } from "./clearTv.js";

/** No connection, or a server that is down or paused: trying again with another code would not help. */
const outOfReach = (status) => !status || status >= 500 || status === 408;
const failed = (status, message) => Object.assign(new Error(message), { status, outOfReach: outOfReach(status) });

async function call(path, body) {
  const { publishableKey } = ServerConfigurationStore.getActive();
  const response = await fetchSupabaseAuth(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: publishableKey },
    body: JSON.stringify(body)
  }).catch((problem) => {
    throw failed(0, problem.message);
  });
  if (!response.ok) throw failed(response.status, `Signing in failed with ${response.status}`);
  return response.json();
}

function secretOfThisTry() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(24));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function accountOf(accessToken) {
  try {
    const payload = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return String(JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "="))).sub || "");
  } catch (_) {
    return "";
  }
}

async function follow(code, nonce, startAgain) {
  const session = await call("/functions/v1/tv-logins-exchange", { code, device_nonce: nonce });
  const accessToken = session.access_token || session.accessToken;
  const refreshToken = session.refresh_token || session.refreshToken;
  if (!accessToken || !refreshToken) throw failed(400, "No session in the answer");
  if (AccountLink.belongsToAnother(accountOf(accessToken))) {
    // Somebody else's history must not end up in this account: this TV starts fresh, after a copy is kept.
    askToClearTv({ session: { accessToken, refreshToken }, copyFor: "another account signed in" });
    startAgain();
    return;
  }
  await AuthManager.commitAuthenticatedSession({ accessToken, refreshToken });
}

/** A code to show, with check() to ask how far the phone is: "pending", "expired" or "done". */
export async function startSignIn({ startAgain = () => globalThis.location.reload() } = {}) {
  const nonce = secretOfThisTry();
  const device = await resolveCurrentDeviceMetadata().catch(() => ({}));
  const rows = await call("/rest/v1/rpc/start_tv_login_session", { p_device_nonce: nonce, p_device_name: device.deviceName || "LG TV" });
  const { code, web_url: link, expires_at: expires, poll_interval_seconds: seconds } = rows[0] || {};
  if (!code) throw failed(400, "No code in the answer");
  let approved = false;
  return {
    code,
    link: link || `${TV_LOGIN_WEB_BASE_URL}#${code}`,
    address: TV_LOGIN_WEB_BASE_URL.replace(/^https:\/\//, "").replace(/\/$/, ""),
    waitMs: Math.max(2, Number(seconds) || 3) * 1000,
    async check() {
      if (!approved) {
        if (Date.parse(expires) <= Date.now() - 60_000) return "expired";
        const [answer] = await call("/rest/v1/rpc/poll_tv_login_session", { p_code: code, p_device_nonce: nonce });
        if (answer?.status === "pending") return "pending";
        if (answer?.status !== "approved") return "expired";
        approved = true;
      }
      await follow(code, nonce, startAgain);
      return "done";
    }
  };
}
