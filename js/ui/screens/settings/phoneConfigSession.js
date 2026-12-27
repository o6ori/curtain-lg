import { startPhoneSession } from "../../../core/phone/phoneSession.js";
import { I18n } from "../../../i18n/index.js";
import { pageDirAttrs } from "./phonePages/phonePageHelpers.js";

const escape = (value) =>
  String(value || "").replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]
  );

export function phoneQrMessageHtml({ instruction, qrDataUrl, url, alt = "" }) {
  return `<div class="settings-phone-qr"><p class="settings-phone-qr-instruction">${escape(instruction)}</p><img class="settings-phone-qr-image" src="${escape(qrDataUrl)}" alt="${escape(alt)}" /><p class="settings-phone-qr-url">${escape(url)}</p></div>`;
}

/**
 * Android's QR configuration mode: the TV shows a QR to a page served by its local service; the page's
 * /api calls reach `handle({ method, path, body })` here, which answers `{ status, json }`.
 * Returns once the QR is shown; `onClose` runs when it is dismissed.
 */
export async function openPhoneConfig(
  screen,
  { buildPage, extra = {}, title, instruction, returnFocusKey, handle, onClose, pageQuery = "" }
) {
  const mountToken = screen.settingsMountToken;
  const current = () => screen.isMounted && screen.settingsMountToken === mountToken;
  const html = buildPage({
    t: (key, params) => I18n.t(key, params || {}),
    dirAttrs: pageDirAttrs(I18n.getLocale?.()),
    extra
  });
  let dialog = null;
  let session;
  try {
    session = await startPhoneSession({
      html,
      handle,
      pageQuery,
      wanted: () => current() && (!dialog || screen.optionDialog === dialog),
      onEnd: onClose
    });
  } catch (problem) {
    if (!current()) return;
    screen.openOptionDialog({
      title,
      message: I18n.t(problem?.reason === "network" ? "error_network_required" : "error_server_ports_unavailable"),
      options: [{ id: "close", label: I18n.t("action_back") }],
      selectedId: "close",
      returnFocusKey
    });
    void screen.render?.({ refreshModel: false });
    return;
  }
  if (!current()) return session.stop();
  screen.openOptionDialog({
    title,
    messageHtml: phoneQrMessageHtml({
      instruction,
      qrDataUrl: session.qr,
      url: session.url,
      alt: I18n.t("cd_qr_code", {}, "QR code")
    }),
    dialogClassName: "settings-phone-qr-dialog",
    options: [{ id: "close", label: I18n.t("addon_qr_close", {}, "Close") }],
    selectedId: "close",
    returnFocusKey,
    onClose: session.stop
  });
  await screen.render?.({ refreshModel: false });
  if (!current()) return session.stop();
  dialog = screen.optionDialog;
}
