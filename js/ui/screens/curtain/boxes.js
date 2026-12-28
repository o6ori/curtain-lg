/** The small boxes over For you and the pages next to it: one to choose in, and one to type in. */
import { TypeOnOk } from "../../components/typeOnOk.js";

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};

/** [choices]: [{ label, on, off }]. [onChoose] gets the chosen one; it is the box's owner that closes it. */
export class ChoiceBox {
  constructor({ title, sub = "", reading = "", choices, at = 0, onChoose }) {
    this.onChoose = onChoose;
    this.node = make("fy-lengths");
    this.node.append(make("fy-lengths-title", title));
    if (sub) this.node.append(make("fy-lengths-sub", sub));
    if (reading) this.node.append((this.reading = make("fy-lengths-reading", reading)));
    this.list = make("fy-lengths-list");
    this.node.append(this.list);
    this.at = at;
    this.show(choices);
  }

  /** The same box with its choices as they are now. */
  show(choices) {
    this.choices = choices;
    this.at = Math.min(this.at, choices.length - 1);
    this.list.textContent = "";
    this.list.append(...choices.map((one) => make(`fy-length${one.on ? " on" : ""}${one.off ? " off" : ""}`, one.label)));
    this.mark();
  }

  mark() {
    [...this.list.children].forEach((node, at) => node.classList.toggle("fy-focus", at === this.at));
    this.list.children[this.at]?.scrollIntoView?.({ block: "nearest" });
  }

  onKeyDown(event) {
    const by = { 38: -1, 40: 1 }[event.keyCode];
    if (by) {
      // A long text is read before the remote gets to the answers.
      const { reading } = this;
      if (reading && this.at === 0) {
        const before = reading.scrollTop;
        reading.scrollTop += by * reading.clientHeight * 0.8;
        if (reading.scrollTop !== before) return;
      }
      this.at = Math.min(this.choices.length - 1, Math.max(0, this.at + by));
      this.mark();
    } else if (event.keyCode === 13 && !event.repeat) this.onChoose(this.choices[this.at]);
  }

  onPointer(target) {
    const at = [...this.list.children].indexOf(target?.closest?.(".fy-length"));
    if (at < 0) return;
    this.at = at;
    this.mark();
    this.onChoose(this.choices[at]);
  }

  close() {
    this.node.remove();
  }
}

/** One line of text. LG's keyboard is there from the start, since the box opens with OK. */
export class TextBox {
  constructor({ title, value = "", secret = false, done, cancel, onDone, onCancel }) {
    this.onDone = onDone;
    this.onCancel = onCancel;
    this.node = make("fy-lengths fy-typing");
    this.box = make("fy-field");
    this.box.tabIndex = -1;
    this.field = document.createElement("input");
    this.field.type = secret ? "password" : "text";
    this.field.autocomplete = "off";
    this.field.spellcheck = false;
    this.field.maxLength = 300;
    this.field.value = value;
    this.box.append(this.field);
    TypeOnOk.prepare(this.box, this.field);
    this.done = make("fy-length", done);
    this.cancel = make("fy-length", cancel);
    this.node.append(make("fy-lengths-title", title), this.box, this.done, this.cancel);
    this.order = [this.box, this.done, this.cancel];
    this.at = 0;
    this.mark();
  }

  open(over) {
    over.append(this.node);
    TypeOnOk.start(this.box);
  }

  mark() {
    this.order.forEach((node, at) => node.classList.toggle("fy-focus", at === this.at));
  }

  onKeyDown(event) {
    const { keyCode } = event;
    const typing = this.box.classList.contains("is-typing");
    if (this.at === 0) {
      if (typing && keyCode === 13) {
        if (event.repeat) return;
        TypeOnOk.stop();
        if (this.field.value.trim()) this.onDone(this.field.value);
        return;
      }
      if (keyCode !== 13 || !event.repeat) if (TypeOnOk.key(this.box, keyCode)) return;
    }
    const by = { 38: -1, 40: 1 }[keyCode];
    if (by) {
      this.at = Math.min(this.order.length - 1, Math.max(0, this.at + by));
      this.mark();
    } else if (keyCode === 13 && !event.repeat) {
      if (this.at === 1) this.onDone(this.field.value);
      else if (this.at === 2) this.onCancel();
    }
  }

  onPointer(target) {
    const at = this.order.findIndex((node) => node.contains(target));
    if (at < 0) return;
    this.at = at;
    this.mark();
    if (at === 1) this.onDone(this.field.value);
    else if (at === 2) this.onCancel();
  }

  /** Back first takes the keyboard away. */
  back() {
    return TypeOnOk.stop();
  }

  close() {
    TypeOnOk.stop();
    this.node.remove();
  }
}
