// The pop-ups that are open, newest last. A TV may report Back only as a step in the browser history,
// which no key listener sees, so the router has to be able to close the one on top.
const open = [];

export function dialogOpened(dialog) {
  open.push(dialog);
}

export function dialogClosed(dialog) {
  const at = open.indexOf(dialog);
  if (at >= 0) open.splice(at, 1);
}

/** Closes the newest pop-up as its own Back key would; false when none is open. */
export function dismissTopDialog() {
  const top = open[open.length - 1];
  if (!top) return false;
  top._dismiss();
  dialogClosed(top);
  return true;
}
