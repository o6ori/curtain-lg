/** The addons, as AddonManagerScreen.kt has them: add one by its address, manage them from the phone, and the list itself. */
import { ScreenUtils } from "../../navigation/screen.js";
import { focusWithoutScroll } from "../../navigation/focusWithoutScroll.js";
import { scrollFocusedIntoContainer } from "../../navigation/scrollFocusedIntoContainer.js";
import { Router } from "../../navigation/routerState.js";
import { AuthManager } from "../../../core/auth/authManager.js";
import { LibrarySyncService } from "../../../core/profile/librarySyncService.js";
import { addonRepository } from "../../../data/repository/addonRepository.js";
import { catalogRepository } from "../../../data/repository/catalogRepository.js";
import { addonList, changeAddon } from "../../../data/repository/addonList.js";
import { Platform } from "../../../platform/index.js";
import { createPhoneSetup } from "../setup/phoneSetup.js";
import { I18n } from "../../../i18n/index.js";

function t(key, fallback = key, params = {}) {
  return I18n.t(key, params, { fallback });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const ADDONS_ROUTE_ENTER_DURATION_MS = 350;
const icon = (name) => `<span class="material-icons" aria-hidden="true">${name}</span>`;

export const PluginScreen = {
  async mount(_params, context) {
    this.container = document.getElementById("plugin");
    ScreenUtils.show(this.container);
    this.pluginRouteEnterPending = true;
    // Back from the phone page or a catalog lands on the button that opened it.
    if (!context?.isBackNavigation || this.row == null) this.row = this.col = 0;
    this.typed = "";
    this.said = "";
    this.removing = null;
    this.syncing = false;
    this.install = createPhoneSetup({
      askAddon: async () => true,
      tell: ({ name }) => {
        this.typed = "";
        this.said = t("lg_addons_added", "Added", [name]);
        void this.render();
      },
      play: (url, title) => Router.navigate("player", { streamUrl: url, playerTitle: title, itemTitle: title, itemType: "movie" })
    });
    this.addons = await addonList({ cacheOnly: true });
    await this.render({ refreshModel: false });
    void this.render();
    if (AuthManager.isAuthenticated) {
      this.scheduleInitialRefresh();
    }
  },

  scheduleInitialRefresh() {
    if (this.initialRefreshTimer) {
      clearTimeout(this.initialRefreshTimer);
    }
    this.initialRefreshTimer = setTimeout(() => {
      this.initialRefreshTimer = null;
      if (Router.getCurrent() === "plugin") {
        void this.refreshAddons();
      }
    }, ADDONS_ROUTE_ENTER_DURATION_MS + 80);
  },

  async refreshAddons({ refreshCatalogs = false } = {}) {
    if (this.syncing) {
      return;
    }
    this.syncing = true;
    await this.render({ refreshModel: true });
    try {
      await LibrarySyncService.pull();
    } catch (error) {
      console.warn("Addon refresh failed", error);
    } finally {
      // Android emits its manual refresh event even when addon reconciliation fails.
      // Smart has a response cache where Android re-requests the visible catalogs,
      // so refresh enabled manifests and invalidate responses for the explicit action.
      if (refreshCatalogs) {
        try {
          await addonRepository.refreshInstalledAddons();
        } catch (error) {
          console.warn("Addon manifest refresh failed", error);
        }
        catalogRepository.clearCache();
      }
    }
    this.syncing = false;
    if (Router.getCurrent() === "plugin") {
      await this.render({ refreshModel: true });
    }
  },

  async render({ refreshModel = true } = {}) {
    if (refreshModel) this.addons = await addonList();
    if (Router.getCurrent() !== "plugin") return;
    const editing = this.field && document.activeElement === this.field;
    // The keyboard would close; the list is drawn once typing is over.
    if (editing) return;
    const mayEdit = addonRepository.canEdit();
    const rows = [];
    const button = (act, className, content, more = "") => {
      rows[rows.length - 1].push(act);
      return `<div role="button" class="addons-focusable ${className}" data-row="${rows.length - 1}" data-col="${rows[rows.length - 1].length - 1}" tabindex="-1" ${more}>${content}</div>`;
    };
    const line = (content) => {
      rows.push([]);
      return content();
    };
    const wide = (act, first, title, subtitle, last) =>
      line(() =>
        button(
          act,
          "addons-large-row",
          `<span class="addons-large-row-icon material-icons" aria-hidden="true">${first}</span>
          <span class="addons-large-row-copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(subtitle)}</small></span>
          <span class="addons-large-row-tail-group"><span class="addons-large-row-tail material-icons" aria-hidden="true">${last}</span></span>`
        )
      );
    const add = () => `
      <section class="addons-install-card">
        <h2>${escapeHtml(t("addon_or_link_title"))}</h2>
        <div class="addons-install-line">
          ${button(() => this.field.focus(), "addons-field", `<input type="url" dir="ltr" autocomplete="off" autocapitalize="none" spellcheck="false" tabindex="-1" placeholder="${escapeHtml(t("addon_install_placeholder"))}" aria-label="${escapeHtml(t("addon_or_link_title"))}">`)}
          ${button(() => this.addTyped(), "addons-install", escapeHtml(t(this.adding ? "addon_installing" : "addon_install_btn")))}
        </div>
        <p>${escapeHtml(this.said || t("addon_install_notice"))}</p>
      </section>`;
    const card = ({ url, name, on, addon }) => {
      const known = Boolean(addon?.version);
      const state = !on ? ["off", t("addons_badge_disabled")] : known ? ["ok", t("addon_health_ok")] : ["down", t("lg_addons_reach")];
      const types = (addon?.rawTypes || addon?.types || []).join(", ");
      return line(
        () => `<article class="addons-installed-card">
          <div class="addons-installed-copy">
            <h3>${escapeHtml(name)}</h3>
            <p class="addons-installed-state">${known ? `v${escapeHtml(addon.version)}` : ""} <b class="${state[0]}">${escapeHtml(state[1])}</b></p>
            ${addon?.description ? `<p>${escapeHtml(addon.description)}</p>` : ""}
            <small>${escapeHtml(t("addon_catalogs_types", "", [addon?.catalogs?.length || 0, types]))}</small>
          </div>
          ${
            mayEdit
              ? `<div class="addons-installed-actions">
            ${button(() => this.change(url, on ? "off" : "on"), "addons-switch", `<span class="settings-toggle-pill${on ? " is-checked" : ""}"><span class="settings-toggle-thumb"></span></span>`, `aria-label="${escapeHtml(t("cd_enable_addon", "", [name]))}" aria-pressed="${on}"`)}
            ${button(() => Router.navigate("addonOrder", { url }), "addons-small", icon("reorder"), `aria-label="${escapeHtml(t("cd_reorder"))}"`)}
            ${button(() => this.askToRemove({ url, name }), "addons-small", icon("delete"), `aria-label="${escapeHtml(t("cd_delete"))}"`)}
          </div>`
              : ""
          }
        </article>`
      );
    };
    const main = [
      mayEdit ? line(add) : `<p class="addons-sync-status">${escapeHtml(t("addon_readonly_notice"))}</p>`,
      mayEdit
        ? wide(() => Router.navigate("phoneSetup", { addonsOnly: true }), "qr_code_2", t("addon_manage_from_phone_title"), t("lg_addons_phone_sub"), "phone_android")
        : "",
      wide(() => this.refreshAddons({ refreshCatalogs: true }), this.syncing ? "hourglass_top" : "sync", t("addon_refresh_action"), t(this.syncing ? "addon_sync_in_progress" : "addon_refresh_default_subtitle"), "refresh"),
      `<h2 class="addons-installed-title">${escapeHtml(t("addon_installed_section"))}</h2>`,
      this.addons.length ? this.addons.map(card).join("") : `<p class="addons-sync-status">${escapeHtml(t("addon_empty"))}</p>`
    ].join("");
    const scrolled = this.container.querySelector(".addons-main")?.scrollTop || 0;
    this.container.innerHTML = `
      <div class="addons-shell addons-route-shell">
        <div class="addons-route-content${this.pluginRouteEnterPending ? " nuvio-route-fade-enter" : ""}">
          <main class="home-main addons-main"><div class="addons-list">${main}</div></main>
        </div>
        ${this.removing ? this.renderQuestion() : ""}
      </div>`;
    this.pluginRouteEnterPending = false;
    this.rows = rows;
    this.container.querySelector(".addons-main").scrollTop = scrolled;
    this.field = this.container.querySelector(".addons-field input");
    if (this.field) {
      this.field.value = this.typed;
      this.field.oninput = () => (this.typed = this.field.value);
    }
    this.container.querySelectorAll(".addons-focusable").forEach((node) => {
      node.onclick = () => {
        if (this.removing) this.removing.yes = node.dataset.answer === "yes";
        else [this.row, this.col] = [Number(node.dataset.row), Number(node.dataset.col)];
        this.applyFocus();
        this.press();
      };
    });
    this.applyFocus();
  },

  renderQuestion() {
    const answer = (word, text) => `<div role="button" class="addons-focusable addons-install" data-answer="${word}" tabindex="-1">${escapeHtml(t(text))}</div>`;
    return `
      <div class="addons-qr-overlay"><div class="addons-question" role="dialog">
        <h2>${escapeHtml(t("addon_delete_confirm_title"))}</h2>
        <p>${escapeHtml(this.removing.name)}</p>
        <div class="addons-install-line">${answer("no", "addon_delete_no")}${answer("yes", "addon_delete_yes")}</div>
      </div></div>`;
  },

  async addTyped() {
    const value = this.typed.trim();
    if (!value || this.adding) return;
    this.adding = true;
    this.said = "";
    await this.render({ refreshModel: false });
    const { json } = await this.install({ method: "POST", path: "/api/link", body: { value } }).catch(() => ({ json: { answer: "UNREACHABLE" } }));
    this.adding = false;
    // One that is an addon says so itself once it is added.
    if (json.answer !== "ASK_ON_TV") this.said = t(`setup_web_${json.answer.toLowerCase()}`);
    await this.render({ refreshModel: false });
  },

  async change(url, change) {
    await changeAddon(url, change);
    await this.render();
  },

  askToRemove(addon) {
    this.removing = { ...addon, yes: false };
    void this.render({ refreshModel: false });
  },

  answerQuestion(yes) {
    const { url } = this.removing;
    this.removing = null;
    if (yes) {
      // The remote stays at the bin of the addon that takes its place.
      void this.change(url, "remove");
    } else void this.render({ refreshModel: false });
  },

  applyFocus() {
    this.container.querySelectorAll(".addons-focusable.focused").forEach((node) => node.classList.remove("focused"));
    if (!this.removing) {
      this.row = Math.max(0, Math.min(this.rows.length - 1, this.row));
      this.col = Math.max(0, Math.min(this.rows[this.row].length - 1, this.col));
    }
    const wanted = this.removing
      ? ({ dataset }) => dataset.answer === (this.removing.yes ? "yes" : "no")
      : ({ dataset }) => dataset.row === String(this.row) && dataset.col === String(this.col);
    const node = Array.from(this.container.querySelectorAll(".addons-focusable")).find(wanted);
    if (!node) return;
    node.classList.add("focused");
    focusWithoutScroll(node);
    if (this.removing) return;
    const anchor = node.closest(".addons-installed-card, .addons-large-row, .addons-install-card") || node;
    scrollFocusedIntoContainer(this.container.querySelector(".addons-main"), node, { anchor, pad: 56, isTopRow: this.row === 0 });
  },

  press() {
    if (this.removing) this.answerQuestion(this.removing.yes);
    else void this.rows[this.row]?.[this.col]?.();
  },

  consumeBackRequest() {
    if (this.field && document.activeElement === this.field) this.field.blur();
    else if (this.removing) this.answerQuestion(false);
    else return false;
    this.applyFocus();
    return true;
  },

  async onKeyDown(event) {
    const code = Number(event?.keyCode || 0);
    if (Platform.isBackEvent(event)) {
      event?.preventDefault?.();
      if (!this.consumeBackRequest()) await Router.back();
      return;
    }
    if (this.field && document.activeElement === this.field) {
      if (code === 13) {
        event.preventDefault?.();
        this.field.blur();
        this.col = 1;
        this.applyFocus();
        await this.addTyped();
        return;
      }
      // Left and right move in the text.
      if (code !== 38 && code !== 40) return;
      this.field.blur();
    }
    if (![13, 37, 38, 39, 40].includes(code)) return;
    event.preventDefault?.();
    // webOS can otherwise press the first button of the page that opens.
    event.stopPropagation?.();
    if (code === 13) {
      if (!event.repeat) this.press();
      return;
    }
    if (this.removing) this.removing.yes = code === 39 || (code !== 37 && this.removing.yes);
    else if (code === 37 || code === 39) this.col += code === 39 ? 1 : -1;
    else this.row += code === 40 ? 1 : -1;
    this.applyFocus();
  },

  cleanup() {
    if (this.initialRefreshTimer) {
      clearTimeout(this.initialRefreshTimer);
      this.initialRefreshTimer = null;
    }
    this.field?.blur();
    this.field = null;
    ScreenUtils.hide(this.container);
  }
};
