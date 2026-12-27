/**
 * A place for text that the remote can pass over. LG's keyboard opens as soon as a text field is focused, also one that
 * can't be written in, and keeps Up and Down for itself from then on. So the remote goes to a box that shows the text,
 * and the field inside it has the focus only between OK and Done or Back.
 */
const TYPING = "is-typing";
let box = null;

const fields = new WeakMap();
const fieldOf = (node) => fields.get(node);

function stop() {
  const node = box;
  if (!node) return false;
  box = null;
  node.classList.remove(TYPING);
  fieldOf(node)?.blur();
  if (node.isConnected) node.focus({ preventScroll: true });
  return true;
}

if (typeof document !== "undefined")
  document.addEventListener?.("keyboardStateChange", ({ detail }) => {
    if (detail?.visibility === false) stop();
  });

export const TypeOnOk = {
  /** [node] is the box, [field] the text field in it. */
  prepare(node, field) {
    fields.set(node, field);
    field.addEventListener("blur", () => {
      if (box === node) stop();
    });
    node.addEventListener("click", () => this.start(node));
  },

  start(node) {
    if (box === node) return;
    const field = fieldOf(node);
    box = node;
    node.classList.add(TYPING);
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
  },

  /** Whether there was something to stop. */
  stop,

  /** A key while [node] is on: true when it was used up here. */
  key(node, code) {
    const on = box === node;
    if (code === 13) on ? stop() : this.start(node);
    else if (on && (code === 38 || code === 40)) stop();
    return code === 13 || (on && (code === 37 || code === 39));
  }
};
