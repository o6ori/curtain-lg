/** The plain full page that setting up uses: a title and words at the left with a short list of choices, a side at the right. */
const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

export class SetupPage {
  constructor() {
    this.node = make("su-page");
    this.words = make("su-words");
    this.rows = make("su-rows");
    this.side = make("su-side");
    const left = make("su-left");
    left.append(this.words, this.rows);
    this.node.append(left, this.side);
    this.choices = [];
    this.at = 0;
  }

  /** [lines] are { text, kind: title | body | strong }; the remote stays on the choice it was on while the list is the same. */
  show({ lines, choices, side }) {
    const before = this.choices[0]?.key === choices[0]?.key && this.choices[this.at]?.key;
    this.words.textContent = "";
    this.words.append(...lines.map(({ text, kind }) => make(`su-${kind || "body"}`, text)));
    this.choices = choices;
    this.at = Math.max(0, choices.findIndex((choice) => choice.key === before));
    this.rows.textContent = "";
    this.rows.append(...choices.map(({ label, note }) => {
      const row = make("su-row", label);
      if (note) row.append(make("su-note", note));
      return row;
    }));
    this.rows.style.display = choices.length ? "" : "none";
    this.side.textContent = "";
    if (side) this.side.append(side);
    this.mark();
  }

  mark() {
    Array.from(this.rows.children).forEach((node, at) => node.classList.toggle("on", at === this.at));
    // A long list moves along with the remote.
    const on = this.rows.children[this.at];
    if (on && this.rows.scrollHeight > this.rows.clientHeight) this.rows.scrollTop = on.offsetTop - (this.rows.clientHeight - on.offsetHeight) / 2;
  }

  onKeyDown(event) {
    const code = event.keyCode;
    if (![13, 37, 38, 39, 40].includes(code)) return;
    event.preventDefault?.();
    if (code === 13) {
      if (!event.repeat) this.choices[this.at]?.act();
      return;
    }
    if ((code === 38 || code === 40) && this.choices.length) this.at = Math.min(this.choices.length - 1, Math.max(0, this.at + (code === 40 ? 1 : -1)));
    this.mark();
  }

  /** The remote's pointer. */
  onPointerSurfaceActivate(target) {
    const at = Array.from(this.rows.children).indexOf(target?.closest?.(".su-row"));
    if (at < 0) return false;
    this.at = at;
    this.mark();
    this.choices[at].act();
    return true;
  }
}

export function steps(list) {
  const node = make("su-steps");
  node.append(...list.map(({ text, state }, at) => {
    const line = make(`su-step ${state || ""}`);
    line.append(make("su-step-mark", state === "done" ? "✓" : String(at + 1)), make("su-step-name", text));
    return line;
  }));
  return node;
}

export function code(picture) {
  const node = document.createElement("img");
  node.className = "su-code";
  node.src = picture;
  return node;
}
