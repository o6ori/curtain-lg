/** Copies of this TV: made here, kept here or on a phone, and put back. */
import { askToRestore } from "../../../core/account/clearTv.js";
import { copyAsText, copyFromText, keepCopy, keptCopies, makeCopy } from "../../../core/account/safetyCopy.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { I18n } from "../../../i18n/index.js";
import { openPhoneConfig } from "./phoneConfigSession.js";
import { buildCopyPage, PIECE } from "./phonePages/copyPage.js";
import { getSettingsSection } from "./settingsScreenHelpers-03-clamp-subtitle-text-opacity.js";

const t = (key, params) => I18n.t(key, params || {});
const SECTION = "backup";
/** Newest first; null until they are read. */
let copies = null;
let failed = "";

const when = (at) => new Date(at).toLocaleString(I18n.getLocale?.(), { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

async function copyNow(about) {
  await SharedCore.saved();
  return makeCopy(about);
}

async function restore(copy) {
  try {
    // Kept again, because one from a phone is not on this TV yet and an old one must not make place for the new one.
    const now = await copyNow("before a copy was put back");
    if (!(await keepCopy(copy)) || !(await keepCopy(now, copy.at))) throw new Error("no room");
    askToRestore(copy.at);
    globalThis.location.reload();
  } catch (error) {
    console.warn("A copy could not be put back", error);
    failed = t("backup_error_restore");
  }
}

function askFirst(screen, copy, returnFocusKey) {
  screen.openOptionDialog({
    title: t("lg_backup_ask"),
    subtitle: `${when(copy.at)}. ${t("lg_backup_ask_sub")}`,
    options: [{ id: "no", labelKey: "action_cancel" }, { id: "yes", labelKey: "backup_restore_button" }],
    selectedId: "no",
    returnFocusKey,
    onSelect: ({ id }) => id === "yes" && restore(copy)
  });
}

async function saveOnPhone(screen, returnFocusKey) {
  const copy = await copyNow("for a phone");
  const text = copyAsText(copy);
  await openPhoneConfig(screen, {
    buildPage: buildCopyPage,
    extra: { saving: true },
    title: t("backup_save_phone"),
    instruction: t("backup_phone_save_instruction"),
    returnFocusKey,
    handle: async ({ method, body }) =>
      method === "GET"
        ? { json: { pieces: Math.ceil(text.length / PIECE), name: `curtain-lg-${new Date(copy.at).toISOString().slice(0, 10)}.json` } }
        : { json: { text: text.slice(body.at * PIECE, (body.at + 1) * PIECE) } }
  });
}

async function takeFromPhone(screen, returnFocusKey) {
  let parts = [];
  await openPhoneConfig(screen, {
    buildPage: buildCopyPage,
    extra: { saving: false },
    title: t("backup_restore_phone"),
    instruction: t("backup_phone_restore_instruction"),
    returnFocusKey,
    handle: async ({ method, body }) => {
      if (method !== "POST") return { status: 404, json: {} };
      if (body.at === 0) parts = [];
      parts.push(String(body.text));
      if (parts.length < body.pieces) return { json: { answer: "MORE" } };
      const copy = copyFromText(parts.join(""));
      parts = [];
      if (!copy) return { json: { answer: "WRONG" } };
      // After the phone has its answer, because the question takes the place of the code.
      setTimeout(() => {
        if (!screen.isMounted || screen.activeSection !== SECTION) return;
        screen.closeOptionDialog();
        askFirst(screen, copy, returnFocusKey);
        void screen.render({ refreshModel: false });
      }, 1500);
      return { json: { answer: "TAKEN" } };
    }
  });
}

export function renderBackupSection() {
  const read = async () => {
    copies = await keptCopies();
    if (this.isMounted && this.activeSection === SECTION && !this.optionDialog) await this.render({ refreshModel: false });
  };
  if (!copies) void read();
  const newest = copies?.[0];
  const row = (id, title, subtitle, act, more = {}) => {
    const focusKey = `backup:${id}`;
    this.actionMap.set(focusKey, () => act(focusKey));
    return this.renderActionRow({ focusKey, title: t(title), subtitle: t(subtitle), ...more });
  };
  const group = (title, rows) => `
      <div class="settings-group-card">
        <div class="settings-group-heading"><div class="settings-group-title">${t(title)}</div></div>
        <div class="settings-stack">${rows.join("")}</div>
      </div>`;
  const back = [
    row(
      "now",
      "backup_now",
      "lg_backup_now_sub",
      async () => {
        failed = (await keepCopy(await copyNow("asked for")).catch(() => false)) ? "" : t("backup_error_save");
        copies = await keptCopies();
      },
      { value: failed || (newest ? t("backup_last", [when(newest.at)]) : "") }
    ),
    row("save", "backup_save_phone", "lg_backup_phone_sub", (key) => saveOnPhone(this, key))
  ];
  const forth = [
    row(
      "restore",
      "lg_backup_restore_tv",
      newest ? "backup_choose_title" : "lg_backup_none",
      (key) =>
        this.openOptionDialog({
          title: t("backup_choose_title"),
          options: copies.map(({ at }) => ({ id: String(at), label: when(at) })),
          selectedId: String(newest.at),
          returnFocusKey: key,
          onSelect: ({ id }) => {
            askFirst(this, copies.find(({ at }) => String(at) === id), key);
            return false;
          }
        }),
      { disabled: !newest }
    ),
    row("take", "backup_restore_phone", "backup_restore_phone_sub", (key) => takeFromPhone(this, key))
  ];
  return `
      ${this.renderSectionHeader(getSettingsSection(SECTION))}
      ${group("backup_group_back_up", back)}
      ${group("backup_group_restore", forth)}
      <p class="settings-row-subtitle">${t("lg_backup_inside")}</p>
    `;
}
