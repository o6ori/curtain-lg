/** What opens from a card of "Streaming services": rows of posters like Home's, under the name of the service. */
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { readSource, tile, tilesKnown } from "../../../core/shared/tileCatalog.js";
import { I18n } from "../../../i18n/index.js";
import { createCurtainPage } from "./curtainPage.js";
import { RowShelf } from "./rowShelf.js";
import { serviceRows } from "./serviceRows.js";
import { itemOf } from "./titleItems.js";

const COLLECTION = "streaming_services";
const listeners = new Set();

async function read(row, page) {
  const answer = await readSource(row.source, page + 1);
  if (!answer) throw new Error("TMDB did not answer");
  const items = await ProfileGuard.fitting(answer.items || [], false);
  return { items: items.map((title) => itemOf(title, row)), hasMore: Boolean(answer.hasMore), nextSkip: page + 1 };
}

const newShelf = () => new RowShelf({ read, changed: () => listeners.forEach((one) => one()) });
let shelf = newShelf();

const rows = {
  watch(changed) {
    listeners.add(changed);
    return () => listeners.delete(changed);
  },
  need: (keys) => shelf.need(keys),
  more: (key) => shelf.more(key),
  /** A row that turned out empty, or that nobody answered for, isn't there; null while the service itself isn't known. */
  page: () => (shelf.all().length ? shelf.all().filter((row) => row.items.length || row.state === "unread" || row.state === "asked") : null)
};

/** The service's name where the other pages have their menu. There is nothing in it to choose. */
class ServiceName {
  constructor() {
    this.node = document.createElement("div");
    this.node.className = "cp-service-name";
    this.focused = null;
  }
  start() {}
  stop() {}
  focus() {}
  blur() {}
  step() {}
}

const page = createCurtainPage("service", { source: rows, stays: false, spot: false, makeMenu: () => new ServiceName() });

export const ServicePage = {
  ...page,

  mount({ service } = {}, { isBackNavigation } = {}) {
    if (this.service !== service || !isBackNavigation) {
      this.service = service;
      this.stage?.destroy();
      this.node?.remove();
      this.node = null;
      shelf = newShelf();
      page.build.call(this);
      if (!this.fill()) void tilesKnown.then(() => this.service === service && this.fill());
    }
    page.mount.call(this);
  },

  /** The rows and the name of the service, once it is known. */
  fill() {
    const folder = tile(COLLECTION, this.service);
    if (!folder) return false;
    const words = (key, fallback) => I18n.t(key, {}, { fallback });
    shelf.set(serviceRows(folder, new Date().toISOString().slice(0, 10), words));
    this.menu.node.textContent = folder.title || "";
    return true;
  },

  consumeBackRequest: () => false
};
