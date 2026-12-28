/** The code that makes a phone a remote. Without a phone that used it, nothing listens once this page is closed. */
import { PhoneRemote } from "../../../core/phone/phoneRemote.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";
import { code, SetupPage } from "./setupPage.js";

const t = (key) => I18n.t(key, {});

export const PhoneRemoteScreen = {
  container: null,

  mount() {
    this.container = document.getElementById("phoneRemote");
    this.container.style.display = "block";
    this.page = new SetupPage();
    this.container.append(this.page.node);
    this.stopWatching = PhoneRemote.watch((state) => this.show(state));
    this.show(PhoneRemote.state());
    PhoneRemote.showCode();
  },

  show({ paired, code: shown, problem }) {
    const lines = [{ text: t("remote_title"), kind: "title" }];
    if (problem) lines.push({ text: t(problem === "network" ? "setup_phone_no_network" : "setup_phone_no_port") });
    else {
      lines.push({ text: t("setup_phone_step_scan") });
      if (shown) lines.push({ text: t("remote_step_use") }, { text: shown.url, kind: "address" });
      lines.push({ text: t("remote_step_stays") });
    }
    if (paired) lines.push({ text: `✓  ${t("remote_connected")}`, kind: "strong" });
    const choices = [{ key: "done", label: t("setup_phone_done"), act: () => void Router.back() }];
    if (paired) choices.push({ key: "disconnect", label: t("remote_disconnect"), note: t("remote_disconnect_sub"), act: () => PhoneRemote.disconnect() });
    this.page.show({ lines, choices, side: shown && code(shown.qr) });
  },

  onKeyDown(event) {
    this.page.onKeyDown(event);
  },

  onPointerSurfaceActivate(target) {
    return this.page.onPointerSurfaceActivate(target);
  },

  cleanup() {
    this.stopWatching?.();
    PhoneRemote.hideCode();
    this.page.node.remove();
    this.container.style.display = "none";
  }
};
