/**
 * A text field that the remote can pass over. LG's keyboard opens as soon as a field that takes text is focused, and
 * keeps Up and Down for itself from then on, so such a field takes text only between OK and Done or Back.
 */
let typing = null;

function stop() {
  const field = typing;
  if (!field) return;
  typing = null;
  field.readOnly = true;
  field.blur?.();
}

if (typeof document !== "undefined")
  document.addEventListener?.("keyboardStateChange", ({ detail }) => {
    if (detail?.visibility === false) stop();
  });

export const TypeOnOk = {
  prepare(field) {
    field.readOnly = true;
    field.addEventListener("blur", () => {
      if (typing === field) stop();
    });
  },

  start(field) {
    // A new focus is what opens the keyboard.
    field.blur?.();
    field.readOnly = false;
    typing = field;
    field.focus?.();
    field.setSelectionRange?.(field.value.length, field.value.length);
  },

  /** Whether there was something to stop. */
  stop() {
    const was = Boolean(typing);
    stop();
    return was;
  },

  /** A key while [field] is on: true when it was used up here. */
  key(field, code) {
    const on = typing === field;
    if (code === 13) on ? stop() : this.start(field);
    else if (on && (code === 38 || code === 40)) stop();
    return code === 13 || (on && (code === 37 || code === 39));
  }
};
