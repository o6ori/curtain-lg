/** A pop-up with a code for the phone. The page behind the code lives as long as the pop-up is open. */
import { startPhoneSession } from "../../core/phone/phoneSession.js";
import { I18n } from "../../i18n/index.js";
import { NuvioDialog } from "./nuvioDialog.js";

const t = (key) => I18n.t(key);

/** [handle] answers what the page asks, as in startPhoneSession. Gives back a function that closes it. */
export function openPhoneDialog({ title, step, html, handle, onClose }) {
  const content = document.createElement("div");
  content.className = "phone-dialog";
  const line = (text, kind = "words") => {
    const node = document.createElement("div");
    node.className = `phone-dialog-${kind}`;
    node.textContent = text;
    content.append(node);
  };
  line(step);
  let open = true;
  let session = null;
  const close = () => {
    if (!open) return;
    open = false;
    void session?.stop();
    dialog.destroy();
    onClose?.();
  };
  const dialog = new NuvioDialog({
    title,
    content,
    widthVw: 40,
    suppressEnterUntilKeyUp: true,
    buttons: [{ label: t("setup_phone_done"), key: "done", onAction: close }],
    onDismiss: close
  });
  dialog.mount(document.body);
  startPhoneSession({ html, handle, wanted: () => open }).then(
    (started) => {
      session = started;
      if (!open) return void started.stop();
      const code = document.createElement("img");
      code.className = "phone-dialog-code";
      code.src = started.qr;
      content.append(code);
      line(t("setup_phone_step_type"));
      line(started.url, "address");
    },
    (problem) => open && line(t(problem?.reason === "network" ? "setup_phone_no_network" : "setup_phone_no_port"))
  );
  return close;
}
