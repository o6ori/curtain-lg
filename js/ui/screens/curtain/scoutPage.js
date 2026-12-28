/**
 * The pages next to For you: Your taste, One title, More filters, a country, Mixes, Mix your own, a mix and Ask. What
 * each shows and does is worked out by the shared code (shared/src/lg/ScoutSheets.kt); this one page draws them all.
 */
import { MixPlay } from "../../../core/mix/mixPlay.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { openedTile } from "../../../core/shared/tileCatalog.js";
import { I18n } from "../../../i18n/index.js";
import { Router } from "../../navigation/routerState.js";
import { ChoiceBox, TextBox } from "./boxes.js";
import { openTitle } from "./openPages.js";
import { loadPicture, logoAddress, wideAddress } from "./pictures.js";
import { ScoutRow } from "./scoutRows.js";

const DIRECTIONS = { 37: "left", 38: "up", 39: "right", 40: "down" };
const TILES = { id: "scout_filters" };
/** How long the remote rests on something before the page follows. */
const FOLLOW_AFTER_MS = 120;

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  if (text) node.textContent = text;
  return node;
};
const word = (key) => I18n.t(key, {});

const streamParams = (play) => ({
  itemId: play.contentId,
  itemType: play.type,
  videoId: play.videoId,
  itemTitle: play.show,
  playerTitle: play.show,
  poster: play.poster || null,
  backdrop: play.background || null,
  logo: play.logo || null,
  season: play.season,
  episode: play.episode,
  episodeTitle: play.title,
  episodes: [],
  mixId: play.mixId,
  manualSelection: !play.pickSource
});

export const ScoutPage = {
  container: null,

  mount({ page, id = "" } = {}, { isBackNavigation } = {}) {
    this.container = document.getElementById("scout");
    this.container.style.display = "block";
    // A mix that played at once doesn't do so again when one comes back to its page.
    const name = page === "playMix" && isBackNavigation ? "mix" : page;
    if (!this.node || this.id !== id || this.name !== name || !isBackNavigation) this.build();
    this.name = name;
    this.id = id;
    this.container.append(this.node);
    this.open = true;
    void SharedCore.ready().then(
      (core) => {
        if (!this.open || this.stopTelling) return;
        this.core = core;
        const done = MixPlay.take(id);
        if (done) core.mixReturned(id, done.contentId, done.videoId, done.how);
        this.stopTelling = core.scoutPage(name, id, (out) => this.show(out), (way) => this.follow(way));
      },
      () => null
    );
  },

  build() {
    this.node?.remove();
    this.node = make("cp-page fy-page sc-page");
    this.pictures = make("fy-pictures");
    this.body = make("sc-body");
    this.top = make("sc-top");
    this.title = make("sc-title");
    this.sub = make("sc-sub");
    this.top.append(this.title, this.sub);
    this.hero = make("sc-hero");
    this.list = make("sc-rows");
    this.note = make("sc-note");
    this.body.append(this.top, this.hero, this.note, this.list);
    this.busy = make("sc-busy");
    this.busy.append(make("sc-dot"), make("sc-dot"), make("sc-dot"));
    this.node.append(this.pictures, make("fy-shade"), this.body, this.busy);
    this.rows = [];
    this.row = null;
    this.out = null;
    this.picture = null;
  },

  show(out) {
    // Another step of the same page (the services, the question, the answer) begins at its own start.
    const first = !this.out || this.out.title !== out.title || this.out.inside !== out.inside;
    if (first) this.moved = false;
    this.out = out;
    this.title.textContent = out.title;
    this.sub.textContent = out.sub;
    this.sub.style.display = out.sub ? "" : "none";
    this.note.textContent = out.note;
    this.note.style.display = out.note ? "" : "none";
    this.node.classList.toggle("loading", out.loading);
    this.showHero(out);
    this.showRows(out, first);
    this.showDialog(out.dialog);
    this.mark();
  },

  showHero({ name, logo, facts, why, about, background }) {
    const signature = JSON.stringify([name, logo, facts, why, about]);
    this.showPicture(wideAddress(background));
    if (this.hero.cpShown === signature) return;
    this.hero.cpShown = signature;
    this.hero.textContent = "";
    const parts = [["fy-name", name], ["fy-meta", facts], ["fy-why", why], ["fy-about", about]].filter(([, text]) => text);
    this.hero.style.display = parts.length ? "" : "none";
    this.hero.append(
      ...parts.map(([className, text]) => {
        const node = make(className, text);
        node.dir = "auto";
        return node;
      })
    );
    if (logo && name)
      void loadPicture(logoAddress(logo)).then((image) => {
        if (!image || this.hero.cpShown !== signature) return;
        image.className = "fy-logo";
        this.hero.firstChild.replaceWith(image);
      });
  },

  showPicture(url) {
    if (!url || this.picture === url) return;
    this.picture = url;
    void loadPicture(url).then((image) => {
      if (!image || this.picture !== url) return;
      image.className = "fy-picture";
      const old = [...this.pictures.children];
      this.pictures.append(image);
      void image.offsetWidth;
      image.classList.add("on");
      setTimeout(() => old.forEach((node) => node.remove()), 320);
    });
  },

  showRows(out, first) {
    const kept = new Map(this.rows.map((row) => [row.key, row]));
    const before = this.rows.map((row) => row.key).join("\n");
    this.rows = out.rows.map((row) => {
      const own = kept.get(row.key);
      if (!own) return new ScoutRow(row);
      own.show(row);
      return own;
    });
    if (before !== this.rows.map((row) => row.key).join("\n")) {
      this.list.textContent = "";
      this.list.append(...this.rows.map((row) => row.node));
    }
    const start = this.rows.find((row) => row.key === out.start && row.open) || this.rows.find((row) => row.open);
    // The first rows can come before the one the page begins on.
    if (first || !this.row || !this.rows.includes(this.row) || !this.row.open || (!this.moved && start)) {
      if (!this.moved && start) start.at = -1;
      this.enter(start);
    }
  },

  enter(row) {
    this.row = row || null;
    row?.enter();
  },

  mark() {
    this.node.querySelectorAll(".sc-focus").forEach((node) => node.classList.remove("sc-focus"));
    if (!this.rows.length) return void (this.body.style.transform = "");
    this.row?.nowNode?.classList.add("sc-focus");
    const width = this.node.offsetWidth;
    const edge = width * 0.02;
    this.rows.forEach((row) => {
      row.slide(width, edge);
      row.fill();
    });
    this.climb();
  },

  /** The page moves up only as far as the remote's row, or its line of a grid, needs. */
  climb() {
    const { row } = this;
    if (!row) return;
    const tall = this.node.offsetHeight;
    const target = row.row.look === "grid" ? row.nowNode : row.node;
    const top = (target === row.node ? 0 : target.offsetTop + row.items.offsetTop) + row.node.offsetTop + this.list.offsetTop;
    const bottom = top + target.offsetHeight + tall * 0.03;
    const next = this.rows[this.rows.indexOf(row) + 1];
    // A little of the next row shows that there is more.
    const wanted = next ? bottom + Math.min(next.node.offsetHeight, tall * 0.1) : bottom;
    let y = this.y || 0;
    if (wanted - y > tall) y = wanted - tall;
    if (top - y < tall * 0.08) y = Math.max(0, top - tall * 0.08);
    if (wanted <= tall) y = 0;
    this.y = y;
    this.body.style.transform = `translate3d(0,${-y}px,0)`;
  },

  showDialog(dialog) {
    if (this.typing) return;
    if (!dialog) {
      if (this.asking) this.closeBox();
      return;
    }
    const signature = JSON.stringify(dialog);
    if (this.asking === signature) return;
    this.closeBox();
    this.asking = signature;
    this.box = new ChoiceBox({ title: dialog.title, sub: dialog.sub, reading: dialog.reading, choices: dialog.items, onChoose: (item) => this.press(item) });
    this.node.append(this.box.node);
  },

  closeBox() {
    this.box?.close();
    this.box = null;
    this.asking = null;
    this.typing = false;
  },

  /** Left without an answer, which the shared code is told where the question was its own. */
  leaveBox() {
    this.closeBox();
    if (this.out?.dialog) this.core?.scoutPress(this.name, this.id, "close", "");
  },

  /** What a press leads to. */
  follow(way) {
    if (!this.open) return;
    if (way.to === "back") return void Router.back({ skipConsume: true });
    if (way.to === "phone") return void Router.navigate("phoneSetup", { aiOnly: true });
    if (way.to === "title") return void openTitle({ id: way.id, type: way.type, catalogType: way.type, title: way.name, poster: way.poster, background: way.background });
    if (way.to === "person") return void Router.navigate("castDetail", { castId: way.id, castName: way.name, castRole: "", castPhoto: way.poster || "" });
    if (way.to === "slice") return way.folder && void Router.navigate("catalogSeeAll", openedTile(this.core, TILES, way.folder));
    if (way.to === "play") {
      MixPlay.start(way.play);
      return void Router.navigate("stream", streamParams(way.play));
    }
    const instead = way.type === "instead";
    if (instead) this.core.scoutClose(this.name, this.id);
    const page = way.to === "mix" && way.type === "play" ? "playMix" : way.to;
    this.leaving = instead;
    void Router.navigate("scout", { page, id: way.id }, instead ? { skipStackPush: true, replaceHistory: true } : {});
  },

  press(item) {
    if (!item || !item.kind || item.off || !this.core) return;
    if (item.ask) return this.type(item);
    this.core.scoutPress(this.name, this.id, item.kind, item.key);
  },

  type(item) {
    this.closeBox();
    this.typing = true;
    this.box = new TextBox({
      title: item.label,
      value: item.given,
      secret: item.ask === "key",
      done: word("common.done"),
      cancel: word("common.cancel"),
      onCancel: () => this.leaveBox(),
      onDone: (text) => {
        this.closeBox();
        if (text.trim()) this.core.scoutGiven(this.name, this.id, item.kind, item.key, text);
      }
    });
    this.box.open(this.node);
  },

  /** In a row that follows the remote, resting on an item chooses it. */
  stand() {
    clearTimeout(this.standing);
    const { row } = this;
    if (!row?.row.live) return;
    this.standing = setTimeout(() => {
      if (this.open && this.row === row && row.now) this.core?.scoutStand(this.name, this.id, row.now.kind, row.now.key);
    }, FOLLOW_AFTER_MS);
  },

  step(direction, held) {
    const { row } = this;
    if (!row) return;
    this.moved = true;
    if (row.step(direction)) {
      this.mark();
      this.stand();
      return;
    }
    if (direction === "left" || direction === "right" || (held && row.row.look !== "grid")) return;
    const by = direction === "down" ? 1 : -1;
    let at = this.rows.indexOf(row) + by;
    while (this.rows[at] && !this.rows[at].open) at += by;
    if (!this.rows[at]) return;
    this.enter(this.rows[at]);
    this.mark();
    this.stand();
  },

  onKeyDown(event) {
    const direction = DIRECTIONS[event.keyCode];
    if (this.box) {
      // While one types, the keys belong to the text.
      if (direction || event.keyCode === 13) this.box.onKeyDown(event);
      return;
    }
    if (!direction && event.keyCode !== 13) return;
    event.preventDefault?.();
    if (direction) this.step(direction, Boolean(event.repeat));
    else if (!event.repeat) this.press(this.row?.now);
  },

  onPointerSurfaceActivate(target) {
    if (this.box) {
      this.box.onPointer(target);
      return true;
    }
    const item = target?.closest?.(".sc-item");
    const row = item && this.rows.find((one) => one.items.contains(item));
    if (!row) return false;
    const at = [...row.items.children].indexOf(item);
    if (!row.row.items[at].kind) return false;
    this.moved = true;
    row.at = at;
    this.row = row;
    this.mark();
    this.press(row.now);
    return true;
  },

  consumeBackRequest() {
    if (this.box) {
      if (this.box.back?.()) return true;
      this.leaveBox();
      return true;
    }
    if (this.out?.inside) {
      this.moved = false;
      this.core.scoutBack(this.name, this.id);
      return true;
    }
    this.core?.scoutClose(this.name, this.id);
    this.leaving = true;
    return false;
  },

  cleanup() {
    this.open = false;
    clearTimeout(this.standing);
    this.closeBox();
    this.stopTelling?.();
    this.stopTelling = null;
    if (!this.leaving) this.core?.scoutHidden(this.name, this.id);
    this.node?.remove();
    if (this.leaving) this.node = null;
    this.leaving = false;
    if (this.container) this.container.style.display = "none";
  }
};
