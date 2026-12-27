/** The first start: the steps from FirstRunScreen.kt that this TV has. */
import { I18n } from "../../../i18n/index.js";
import { requestAppExit } from "../../navigation/appExit.js";
import { Router } from "../../navigation/routerState.js";
import { FirstRun } from "../../../core/setup/firstRun.js";
import { SetupPage, steps } from "./setupPage.js";

const t = (key) => I18n.t(key, {});

export const FirstRunScreen = {
  container: null,

  mount() {
    this.container = document.getElementById("firstRun");
    this.container.style.display = "block";
    this.page = new SetupPage();
    this.container.append(this.page.node);
    this.open = {};
    this.show({ service: false, addon: false });
    const visit = this.open;
    void FirstRun.facts().then((facts) => this.open === visit && this.show(facts));
    const guard = globalThis.NuvioBootGuard;
    if (guard?.isSplashVisible?.() && !guard.isActive()) guard.ready();
  },

  show(facts) {
    const ready = facts.addon;
    const home = { key: "home", label: t(ready ? "first_run_home" : "first_run_home_now"), act: () => this.leave() };
    const phone = { key: "phone", label: t("first_run_phone_do"), act: () => Router.navigate("phoneSetup") };
    const addon = { key: "addon", label: t("first_run_addon_do"), act: () => Router.navigate("plugin") };
    this.page.show({
      lines: [
        { text: "Curtain", kind: "brand" },
        { text: t(ready ? "first_run_ready" : "first_run_phone"), kind: "title" },
        { text: t(ready ? "first_run_ready_body" : "first_run_phone_body") }
      ],
      choices: ready ? [home, phone] : [phone, addon, home],
      side: steps([
        { text: t("first_run_phone"), state: ready ? "done" : "now" },
        { text: t("first_run_service"), state: facts.service ? "done" : "" },
        { text: t("first_run_addon"), state: facts.addon ? "done" : "" },
        { text: t("first_run_play"), state: ready ? "now" : "" }
      ])
    });
  },

  leave() {
    FirstRun.leave();
    void Router.navigate("home", {}, { replaceHistory: true, skipStackPush: true });
  },

  onKeyDown(event) {
    this.page.onKeyDown(event);
  },

  onPointerSurfaceActivate(target) {
    return this.page.onPointerSurfaceActivate(target);
  },

  consumeBackRequest() {
    requestAppExit({ ask: true });
    return true;
  },

  cleanup() {
    this.open = null;
    this.page.node.remove();
    this.container.style.display = "none";
  }
};
