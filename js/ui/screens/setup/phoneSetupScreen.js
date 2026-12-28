/** One code for the phone. The page behind it lives exactly as long as this page is in front. */
import { startPhoneSession } from "../../../core/phone/phoneSession.js";
import { I18n } from "../../../i18n/index.js";
import { TrackerSignIn } from "../../../core/tracking/trackerSignIn.js";
import { Router } from "../../navigation/routerState.js";
import { createPhoneSetup, SECTIONS } from "./phoneSetup.js";
import { buildPhoneSetupPage } from "./phoneSetupPage.js";
import { code, SetupPage } from "./setupPage.js";

const NEWS_SHOWN = 4;
const t = (key, params) => I18n.t(key, params || {});

export const PhoneSetupScreen = {
  container: null,

  mount(params) {
    this.forgottenPinOf = params?.forgottenPinOf || null;
    this.tracker = params?.tracker || null;
    this.sections = this.forgottenPinOf ? ["pin"] : params?.addonsOnly ? ["addons"] : params?.aiOnly ? ["ai"] : this.tracker ? [this.tracker] : SECTIONS;
    this.container = document.getElementById("phoneSetup");
    this.container.style.display = "block";
    this.page = new SetupPage();
    this.container.append(this.page.node);
    this.open = {};
    this.news = [];
    this.session = null;
    this.problem = null;
    this.question = null;
    this.restart = false;
    this.show();
    void this.start(this.open);
  },

  trackerName() {
    return this.tracker === "trakt" ? "Trakt" : "Simkl";
  },

  async start(visit) {
    const wanted = () => this.open === visit;
    try {
      const session = await startPhoneSession({
        html: buildPhoneSetupPage({ t, locale: I18n.getLocale?.(), sections: this.sections, title: this.tracker ? t("lg_tracker_title", [this.trackerName()]) : undefined }),
        wanted,
        handle: createPhoneSetup({
          forgottenPinOf: this.forgottenPinOf,
          tell: (news) => {
            this.restart = this.restart || Boolean(news.restart);
            this.news = [...this.news.filter((one) => one.word !== news.word || one.name !== news.name), news];
            if (!wanted()) return;
            this.show();
            if (this.tracker) this.signInNext(visit);
          },
          askAddon: (addon) => new Promise((answer) => this.ask(addon, answer)),
          play: (url, title) => wanted() && Router.navigate("player", { streamUrl: url, playerTitle: title, itemTitle: title, itemType: "movie" })
        })
      });
      if (!wanted()) return session.stop();
      this.session = session;
    } catch (problem) {
      this.problem = problem?.reason || "port";
    }
    if (wanted()) this.show();
  },

  /** Tracking goes on with the sign-in itself; the phone gets its answer first. */
  signInNext(visit) {
    setTimeout(() => {
      if (this.open !== visit) return;
      TrackerSignIn.wanted = this.tracker;
      void this.done();
    }, 1500);
  },

  /** An addon is only added once somebody at the TV says so. */
  ask(addon, answer) {
    this.question?.answer(false);
    this.question = {
      ...addon,
      answer: (yes) => {
        this.question = null;
        answer(yes);
        if (this.open) this.show();
      }
    };
    this.show();
  },

  show() {
    if (this.question) {
      const { name, from, answer } = this.question;
      this.page.show({
        lines: [{ text: t("setup_phone_ask_addon", [name]), kind: "title" }, { text: t("setup_phone_ask_addon_from", [from]) }],
        choices: [
          { key: "add", label: t("setup_phone_add"), act: () => answer(true) },
          { key: "no", label: t("setup_phone_dont_add"), act: () => answer(false) }
        ]
      });
      return;
    }
    const lines = [{ text: t(this.forgottenPinOf ? "setup_phone_pin_title" : "setup_phone_title"), kind: "title" }];
    if (this.tracker) {
      const name = this.trackerName();
      lines[0].text = t("lg_tracker_title", [name]);
      lines.push({ text: t("lg_tracker_body", [name]) });
    }
    if (this.forgottenPinOf) lines.push({ text: t("setup_phone_pin_body") });
    if (this.problem) lines.push({ text: t(this.problem === "network" ? "setup_phone_no_network" : "setup_phone_no_port") });
    else {
      lines.push({ text: t("setup_phone_step_scan") });
      if (this.session) lines.push({ text: t("setup_phone_step_type") }, { text: this.session.url, kind: "address" });
      lines.push({ text: t("setup_phone_step_close") });
    }
    this.news.slice(-NEWS_SHOWN).forEach((news) => lines.push({ text: `✓  ${t(`setup_phone_log_${news.word}`, [news.name])}`, kind: "strong" }));
    this.page.show({ lines, choices: [{ key: "done", label: t("setup_phone_done"), act: () => void this.done() }], side: this.session && code(this.session.qr) });
  },

  /** Most of the app reads TMDB's key once when it starts. */
  async done() {
    if (!this.restart) return void Router.back();
    await this.session?.stop();
    globalThis.location.reload();
  },

  onKeyDown(event) {
    this.page.onKeyDown(event);
  },

  onPointerSurfaceActivate(target) {
    return this.page.onPointerSurfaceActivate(target);
  },

  consumeBackRequest() {
    if (this.question) this.question.answer(false);
    else if (this.restart) void this.done();
    // Going back as everywhere else; done() does the same, so it can't be asked from here.
    else return false;
    return true;
  },

  cleanup() {
    this.open = null;
    this.question?.answer(false);
    this.session?.stop();
    this.session = null;
    this.page.node.remove();
    this.container.style.display = "none";
  }
};
