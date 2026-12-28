/** Asks for a profile's PIN over whatever is there, with the keypad of the profile page. */
import { ProfileGuard } from "../../core/profile/profileGuard.js";
import { I18n } from "../../i18n/index.js";
import { NuvioDialog } from "./nuvioDialog.js";

const LENGTH = 4;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "delete", "0", "forgot"];
const ACROSS = 3;
const t = (key, values = []) => I18n.t(key, values);

const make = (tag, className, text) => {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

/** The key [way] of the one at [at]; at an edge it stays. */
export function nextPinKey(at, way) {
  const column = at % ACROSS;
  if (way === "left") return column ? at - 1 : at;
  if (way === "right") return column < ACROSS - 1 ? at + 1 : at;
  const next = at + (way === "down" ? ACROSS : -ACROSS);
  return KEYS[next] ? next : at;
}

export function digitOf({ key, keyCode }) {
  if (/^\d$/.test(String(key || ""))) return String(key);
  const code = Number(keyCode || 0);
  if (code >= 48 && code <= 57) return String(code - 48);
  return code >= 96 && code <= 105 ? String(code - 96) : null;
}

/**
 * [onOpen] is told when the PIN of [profileId] was right (what [check] says of what was typed), [onLeave] when it was given up, [onForgot] when it is lost.
 * Gives back how to take the question away.
 */
export function askPin({ profileId, heading, support, onOpen, onLeave, onForgot, held = false, check = (pin) => ProfileGuard.checkPin(profileId, pin) }) {
  let typed = "";
  let at = 0;
  let checking = false;
  const row = make("div", "profile-pin-box-row");
  row.dir = "ltr";
  const boxes = Array.from({ length: LENGTH }, () => {
    const box = make("span", "profile-pin-box");
    box.append(make("span", "profile-pin-dot"), make("span", "profile-pin-cursor"));
    row.append(box);
    return box;
  });
  const pad = make("div", "pin-pad");
  pad.dir = "ltr";
  const keys = KEYS.map((name, i) => {
    const key = make("button", `profile-pin-key${name.length > 1 ? " pin-word" : ""}`, { delete: "⌫", forgot: t("profile_pin_forgot") }[name] || name);
    key.type = "button";
    key.addEventListener("mouseenter", () => focus(i));
    key.addEventListener("click", (event) => event.detail && press(name));
    pad.append(key);
    return key;
  });
  const focus = (i) => {
    at = i;
    keys.forEach((key, n) => key.classList.toggle("focused", n === i));
  };
  const show = (wrong) =>
    boxes.forEach((box, i) => {
      box.classList.toggle("is-filled", i < typed.length);
      box.classList.toggle("is-active", i === typed.length && !checking);
      box.classList.toggle("is-error", Boolean(wrong));
    });

  const dialog = new NuvioDialog({
    title: heading,
    subtitle: support,
    panelClassName: "pin-ask",
    suppressEnterUntilKeyUp: held,
    content: () => {
      const content = make("div", "pin-ask-content");
      content.append(row, pad);
      return content;
    },
    onKey: (key, event) => {
      const way = (key.isLeft && "left") || (key.isRight && "right") || (key.isUp && "up") || (key.isDown && "down");
      const digit = digitOf(event);
      if (way) focus(nextPinKey(at, way));
      else if (digit !== null) press(digit);
      else if (key.isEnter && !event.repeat && !dialog._enterSuppressed) press(KEYS[at]);
      return true;
    },
    onDismiss: () => onLeave?.()
  });

  async function press(name) {
    if (checking) return;
    if (name === "forgot") {
      dialog.destroy();
      onForgot();
      return;
    }
    typed = name === "delete" ? typed.slice(0, -1) : typed + name;
    checking = typed.length === LENGTH;
    show();
    if (!checking) return;
    dialog.setSubtitle(t("profile_pin_verifying"));
    // The check itself holds the page for a moment, so the last dot is drawn first.
    await new Promise((resolve) => setTimeout(resolve, 60));
    const answer = await check(typed).catch(() => null);
    if (dialog._destroyed) return;
    if (answer?.unlocked) {
      dialog.destroy();
      onOpen();
      return;
    }
    typed = "";
    checking = false;
    dialog.setSubtitle(
      !answer
        ? t("profile_pin_verify_error")
        : answer.retryAfterSeconds > 0
          ? t("profile_pin_locked", [answer.retryAfterSeconds])
          : t("profile_pin_invalid")
    );
    show(true);
  }

  focus(0);
  show();
  dialog.mount(document.body);
  return () => dialog.destroy();
}
