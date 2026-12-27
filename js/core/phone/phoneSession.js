/**
 * A page for the phone. The helper on the TV serves it and passes on what it asks; [handle] answers here, so the helper
 * knows nothing of keys. It lives until [stop], or until [wanted] says no. Five [tokenBytes] make an address that can be
 * typed from the screen, as on the Fire TV.
 */
import { Platform } from "../../platform/index.js";
import { PluginServiceClient } from "../../platform/pluginServiceClient.js";
import { withRequestTimeout } from "../network/requestTimeout.js";
import { QrCodeGenerator } from "../qr/qrCodeGenerator.js";

const POLL_MS = 500;

/** Why there is no page: "port" when the helper can't serve one, "network" when the TV has no address. */
export class PhoneProblem extends Error {
  constructor(reason) {
    super(`phone page: ${reason}`);
    this.reason = reason;
  }
}

export async function startPhoneSession({ html, handle, wanted, onEnd, pageQuery = "", tokenBytes = 32 }) {
  const bytes = new Uint8Array(tokenBytes);
  globalThis.crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const health = await PluginServiceClient.ensureReady({ force: true }).catch(() => {
    throw new PhoneProblem("port");
  });
  const port = Number(health.port || (Platform.isWebOS() ? 2721 : 2711));
  const control = (action, payload = {}) =>
    withRequestTimeout(async (signal) => {
      const response = await fetch(`http://127.0.0.1:${port}/phone-config`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, token, ...payload }),
        signal
      });
      if (!response.ok) throw new Error("phone config service");
      return response.json();
    }, 15000);
  const session = await control("start", { html }).catch(() => {
    throw new PhoneProblem("port");
  });

  let closed = false;
  let timer = null;
  const stop = () => {
    if (closed) return null;
    closed = true;
    clearTimeout(timer);
    onEnd?.();
    return control("stop").catch(() => null);
  };

  let address = session.address;
  if (!address && Platform.isTizen()) {
    try {
      address = globalThis.webapis?.network?.getIp?.();
    } catch (_) {
      /* No usable local address. */
    }
  }
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(address || "") || /^127\./.test(address)) {
    stop();
    throw new PhoneProblem("network");
  }

  const answer = async (request) => {
    let given;
    try {
      given = await handle({ method: request.method, path: request.path, body: request.body ? JSON.parse(request.body) : null });
    } catch (error) {
      given = { status: 400, json: { error: error?.message || "invalid" } };
    }
    await control("respond", { id: request.id, status: given?.status || 200, body: JSON.stringify(given?.json ?? {}) });
  };
  const poll = async () => {
    if (closed) return;
    if (!wanted()) return stop();
    try {
      const { requests = [] } = await control("read");
      for (const request of requests) await answer(request);
    } catch (_) {
      return stop();
    }
    if (!closed) timer = setTimeout(poll, POLL_MS);
  };
  timer = setTimeout(poll, POLL_MS);

  const url = `http://${address}:${session.port}/${token}/${pageQuery ? `?${pageQuery}` : ""}`;
  const canvas = document.createElement("canvas");
  await QrCodeGenerator.generate(canvas, url, 420);
  return { url, qr: canvas.toDataURL("image/png"), stop };
}
