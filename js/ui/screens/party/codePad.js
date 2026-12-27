/** Typing a party code with the remote: every letter a code can have, so no keyboard has to open. */
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const WIDE = 8;
const LENGTH = 6;

const make = (className, text = "") => {
  const node = document.createElement("div");
  node.className = className;
  node.textContent = text;
  return node;
};

export class CodePad {
  constructor({ title, done }) {
    this.done = done;
    this.code = "";
    this.at = 0;
    this.keys = [...LETTERS, "⌫"];
    this.slots = make("pa-slots");
    this.grid = make("pa-keys");
    this.grid.append(...this.keys.map((key) => make("pa-key", key)));
    this.note = make("su-body");
    this.node = make("pa-pad");
    this.node.append(make("su-strong", title), this.slots, this.note, this.grid);
    this.draw();
  }

  draw() {
    this.slots.textContent = "";
    for (let i = 0; i < LENGTH; i += 1) this.slots.append(make(`pa-slot${i === this.code.length ? " here" : ""}`, this.code[i] || ""));
    Array.from(this.grid.children).forEach((node, at) => node.classList.toggle("on", at === this.at));
  }

  wrong(text) {
    this.note.textContent = text;
    this.code = "";
    this.draw();
  }

  type(key) {
    this.note.textContent = "";
    if (key === "⌫") this.code = this.code.slice(0, -1);
    else if (this.code.length < LENGTH) this.code += key;
    this.draw();
    if (this.code.length === LENGTH && key !== "⌫") this.done(this.code);
  }

  onKeyDown(event) {
    const code = event.keyCode;
    const typed = String(event.key || "").toUpperCase();
    if (typed.length === 1 && LETTERS.includes(typed)) {
      event.preventDefault?.();
      this.type(typed);
      return;
    }
    const step = { 37: -1, 39: 1, 38: -WIDE, 40: WIDE }[code];
    if (!step && code !== 13) return;
    event.preventDefault?.();
    if (code === 13) {
      if (!event.repeat) this.type(this.keys[this.at]);
      return;
    }
    const last = this.keys.length - 1;
    const next = this.at + step;
    if (Math.abs(step) === 1) this.at = Math.floor(next / WIDE) === Math.floor(this.at / WIDE) && next >= 0 && next <= last ? next : this.at;
    else if (next >= 0 && next <= last) this.at = next;
    else if (step > 0 && Math.floor(this.at / WIDE) < Math.floor(last / WIDE)) this.at = last;
    this.draw();
  }

  /** The remote's pointer. */
  press(target) {
    const at = Array.from(this.grid.children).indexOf(target?.closest?.(".pa-key"));
    if (at < 0) return false;
    this.at = at;
    this.type(this.keys[at]);
    return true;
  }
}
