/** Signing in with the phone (SignInScreen.kt): a code to scan, and this TV follows by itself. */
import { startSignIn } from "../../../core/account/signIn.js";
import { AuthManager } from "../../../core/auth/authManager.js";
import { AuthState } from "../../../core/auth/authState.js";
import { QrCodeGenerator } from "../../../core/qr/qrCodeGenerator.js";
import { I18n } from "../../../i18n/index.js";
import { requestAppExit } from "../../navigation/appExit.js";
import { code as picture, SetupPage } from "../setup/setupPage.js";

const t = (key, params) => I18n.t(key, params || {});
/** One poll that fails is nothing yet: the wifi of a TV that just woke up comes and goes. */
const TRIES = 4;

const spaced = (code) => (code.match(/.{1,4}/g) || []).join(" ");

function line(text, kind) {
  const node = document.createElement("div");
  node.className = `su-${kind || "body"}`;
  node.textContent = text;
  return node;
}

function forThePhone(attempt, problem) {
  const node = document.createElement("div");
  node.className = "su-phone";
  if (problem) node.append(line(problem, "strong"));
  else if (!attempt) node.append(line(t("sign_in_preparing")));
  else
    node.append(
      line(t("sign_in_scan"), "strong"),
      picture(attempt.picture),
      line(t("sign_in_or_type", [attempt.address])),
      line(spaced(attempt.code), "typed")
    );
  return node;
}

export const SignInScreen = {
  container: null,
  /** Set by the app: goes in without an account this once. */
  goInWithout: null,

  mount(params) {
    this.canGoBack = Boolean(params?.fromSettings);
    this.container = document.getElementById("signIn");
    this.container.style.display = "block";
    this.page = new SetupPage();
    this.container.append(this.page.node);
    this.finishing = AuthManager.getAuthState() === AuthState.AUTHENTICATED;
    if (this.finishing) this.show();
    else void this.start();
    const guard = globalThis.NuvioBootGuard;
    if (guard?.isSplashVisible?.() && !guard.isActive()) guard.ready();
  },

  async start() {
    const visit = {};
    this.visit = visit;
    const wanted = () => this.visit === visit;
    const wait = (ms) => new Promise((resolve) => (this.timer = setTimeout(resolve, ms)));
    clearTimeout(this.timer);
    this.attempt = null;
    this.problem = null;
    this.show();
    let failures = 0;
    try {
      const attempt = await startSignIn();
      if (!wanted()) return;
      const canvas = document.createElement("canvas");
      await QrCodeGenerator.generate(canvas, attempt.link, 540);
      if (!wanted()) return;
      this.attempt = { ...attempt, picture: canvas.toDataURL("image/png") };
      this.show();
      while (wanted()) {
        await wait(attempt.waitMs);
        if (!wanted()) return;
        const answer = await attempt.check().then(
          (word) => {
            failures = 0;
            return word;
          },
          (problem) => {
            failures += 1;
            if (!problem.outOfReach || failures >= TRIES) throw problem;
            return "pending";
          }
        );
        if (answer === "expired") return void (wanted() && this.start());
        if (answer === "done") return void this.finish();
      }
    } catch (problem) {
      if (!wanted()) return;
      this.problem = problem;
      this.show();
    }
  },

  /** The app goes on by itself once the profiles are here. */
  finish() {
    if (!this.container || !this.page) return;
    this.finishing = true;
    this.show();
  },

  show() {
    if (this.finishing) {
      this.page.show({
        lines: [{ text: "Curtain", kind: "brand" }, { text: t("sign_in_finishing"), kind: "title" }, { text: t("sign_in_finishing_body") }],
        choices: []
      });
      return;
    }
    const choices = [{ key: "code", label: t(this.problem ? "sign_in_again" : "sign_in_new_code"), act: () => void this.start() }];
    if (this.problem?.outOfReach && !this.canGoBack) choices.push({ key: "without", label: t("sign_in_without"), note: t("sign_in_without_body"), act: () => this.goInWithout?.() });
    const problem = this.problem && t(this.problem.outOfReach ? "sign_in_out_of_reach" : "sign_in_failed");
    this.page.show({
      lines: [{ text: "Curtain", kind: "brand" }, { text: t("sign_in_title"), kind: "title" }, { text: t("sign_in_body") }],
      choices,
      side: forThePhone(this.attempt, problem)
    });
  },

  onKeyDown(event) {
    this.page.onKeyDown(event);
  },

  onPointerSurfaceActivate(target) {
    return this.page.onPointerSurfaceActivate(target);
  },

  consumeBackRequest() {
    if (this.canGoBack && !this.finishing) return false;
    requestAppExit({ ask: true });
    return true;
  },

  cleanup() {
    this.visit = null;
    clearTimeout(this.timer);
    this.page?.node.remove();
    this.page = null;
    this.container.style.display = "none";
  }
};
