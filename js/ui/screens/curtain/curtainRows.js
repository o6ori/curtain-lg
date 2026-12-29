/** Where the rows of Home, Shows and Movies come from: Curtain's own rows, the add-ons, and what was half watched. */
import {
  buildCatalogDisableKey,
  buildCatalogOrderKey,
  catalogRequiredExtraDefaults,
  catalogShouldShowOnHome,
  catalogSkipStep,
  catalogSupportsExtra
} from "../../../core/addons/homeCatalogs.js";
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { setTiles } from "../../../core/shared/tileCatalog.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { LocalStore } from "../../../core/storage/localStore.js";
import { HomeCatalogStore } from "../../../data/local/homeCatalogStore.js";
import { TMDB_KEY } from "../../../data/local/tmdbKeyStore.js";
import { addonRepository } from "../../../data/repository/addonRepository.js";
import { catalogRepository } from "../../../data/repository/catalogRepository.js";
import { I18n } from "../../../i18n/index.js";
import { loadContinueWatching } from "../../navigation/lateParts.js";
import { HomeSnapshot } from "./homeSnapshot.js";
import { RowShelf, withTypesOnSharedTitles } from "./rowShelf.js";
import { continueItemOf, itemOf, tileOf } from "./titleItems.js";

const CONTINUE = "continue_watching";
const TELL_AFTER_MS = 40;
const t = (key, fallback) => I18n.t(key, {}, { fallback });

const listeners = new Set();
let starting = null;
let core = null;
let own = null;
let stopOwn = null;
let goOn = [];
let goOnRun = 0;
let goOnKnown = false;
let telling = null;
/** The first list of rows is known, so a page with none really has none. */
let known = false;

const tell = () => {
  if (telling) return;
  telling = setTimeout(() => {
    telling = null;
    listeners.forEach((one) => one());
  }, TELL_AFTER_MS);
};

async function read(row, skip) {
  if (row.own) {
    const page = await core.row(row.addonId, row.catalogId, row.type, skip);
    return { items: (await ProfileGuard.fitting(page?.items || [], false)).map((title) => itemOf(title, row)), hasMore: Boolean(page?.hasMore), nextSkip: page?.nextSkip || 0 };
  }
  const answer = await catalogRepository.getCatalog({
    addonBaseUrl: row.addonBaseUrl,
    addonId: row.addonId,
    addonName: row.addonName,
    catalogId: row.catalogId,
    catalogName: row.title,
    type: row.type,
    skip,
    skipStep: row.skipStep,
    supportsSkip: row.supportsSkip,
    extraArgs: row.extraArgs
  });
  if (answer?.status !== "success") throw new Error("the add-on did not answer");
  const { items, hasMore, nextSkip } = answer.data;
  return { items: items.map((title) => itemOf(title, row)), hasMore, nextSkip };
}

const shelf = new RowShelf({ read, changed: tell });

function rowsOfAddon(addon, isOwn) {
  return (addon.catalogs || []).filter((catalog) => isOwn || catalogShouldShowOnHome(catalog)).map((catalog) => {
    const type = catalog.apiType || catalog.rawType || catalog.type;
    return {
      key: buildCatalogOrderKey(addon.id, type, catalog.id),
      off: buildCatalogDisableKey(addon.baseUrl, type, catalog.id, catalog.name),
      title: catalog.name,
      own: isOwn,
      addonId: addon.id,
      addonBaseUrl: addon.baseUrl,
      addonName: addon.displayName || addon.name,
      catalogId: catalog.id,
      type,
      ...(isOwn
        ? { ranked: /topten$/.test(addon.id) }
        : { supportsSkip: catalogSupportsExtra(catalog, "skip"), skipStep: catalogSkipStep(catalog), extraArgs: catalogRequiredExtraDefaults(catalog) })
    };
  });
}

const rowOfCollection = (collection) => ({
  key: `collection_${collection.id}`,
  title: collection.title,
  tiles: true,
  type: null,
  items: collection.folders.map((folder) => tileOf(folder, collection))
});

let arranging = 0;

async function arrange() {
  const run = (arranging += 1);
  const addons = await addonRepository.getInstalledAddons({ staleWhileRevalidate: true }).catch(() => []);
  if (run !== arranging) return;
  const { disabled } = HomeCatalogStore.get();
  const off = new Set(disabled);
  // Channels and cloud files have no rating, so a profile with an age limit does without them.
  const rated = ({ type }) => !ProfileGuard.limited() || ["movie", "series", "mixed", "all"].includes(String(type).toLowerCase());
  const rows = [
    ...addons.flatMap((addon) => rowsOfAddon(addon, false)).filter(rated),
    ...(own?.addons || []).flatMap((addon) => rowsOfAddon(addon, true)),
    ...(own?.collections || []).filter((collection) => collection.folders?.length).map(rowOfCollection)
  ].filter((row) => !off.has(row.key) && !off.has(row.off));
  const byKey = new Map(rows.map((row) => [row.key, row]));
  const order = own ? own.order.filter((key) => byKey.has(key)) : [...byKey.keys()];
  // Before the shared code runs, the add-ons' rows are shown as they come.
  known = Boolean(own) || rows.length > 0 || !core;
  shelf.set(withTypesOnSharedTitles(order.map((key) => byKey.get(key)), t("type_movies", "Movies"), t("nav_shows", "Shows")));
}

function listen() {
  stopOwn?.();
  const { order, disabled } = HomeCatalogStore.get();
  const heard = new Set();
  stopOwn = core.rows(order, disabled, (now) => {
    own = now;
    setTiles(core, now.collections);
    for (const addon of now.addons) {
      if (heard.has(addon.id)) continue;
      heard.add(addon.id);
      core.rowChanges(addon.id, () => shelf.renew((row) => row.own && row.addonId === addon.id));
    }
    void arrange();
  });
}

async function start() {
  core = await SharedCore.ready().catch(() => null);
  if (core) listen();
  else await arrange();
  addonRepository.onInstalledAddonsChanged(() => void arrange());
  LocalStore.watch("homeCatalogPrefs", () => (core ? listen() : void arrange()));
  const again = () => {
    shelf.forget();
    if (core) listen();
    else void arrange();
  };
  let profile = ProfileManager.getActiveProfileId();
  LocalStore.watch("activeProfileId", () => {
    // The one whose rows are read already was chosen again.
    if (profile === ProfileManager.getActiveProfileId()) return;
    profile = ProfileManager.getActiveProfileId();
    goOn = [];
    goOnKnown = false;
    again();
  });
  // Another limit, or the first key to look ratings up with.
  ProfileGuard.watch(again);
  LocalStore.watch(TMDB_KEY, () => ProfileGuard.isKids() && again());
}

/** What each page was last given, and which of it stands there: { given, shown, busy, late }. */
const sorted = new Map();
const sameRows = (one, other) => one?.length === other.length && one.every((row, at) => ["key", "title", "titleOnItsPage", "items", "loading"].every((name) => row[name] === other[at][name]));

/** The shared code says which rows stand on a page. Until it has, what it said last counts. */
function sortOut(page, rows, loading) {
  const now = sorted.get(page) || { given: null, shown: null, busy: false };
  sorted.set(page, now);
  const given = rows.map((row) => ({ key: row.key, title: row.title, titleOnItsPage: row.titleOnItsPage || null, items: row.items, loading: loading(row) }));
  now.late = !sameRows(now.given, given);
  if (!now.late || now.busy) return now;
  now.busy = true;
  const done = (shown) => {
    Object.assign(now, { busy: false, given }, shown && { shown });
    listeners.forEach((one) => one());
  };
  void core
    .onPage(
      page,
      rows.map((row, at) => ({
        ...given[at],
        addonId: row.addonId || null,
        catalogId: row.catalogId || null,
        type: row.type,
        items: row.items.map(({ id, type }) => ({ id, type }))
      }))
    )
    .then(done, () => done(null));
  return now;
}

/** [kept] is what the first rows had last time: it stands in for titles that are still on their way. */
function rowsOf(page, kept = new Map()) {
  if (!known) return { rows: null };
  const before = (key, items) => (items.length ? items : kept.get(key)?.items || items);
  const loading = (row) => !row.items.length && (row.state === "unread" || row.state === "asked");
  const there = shelf.all().filter((row) => row.items.length || loading(row));
  const going = goOnKnown ? goOn : before(CONTINUE, goOn);
  const continued = page === "home" && going.length ? [{ key: CONTINUE, title: t("continue_watching", "Continue Watching"), items: going, hasMore: false }] : [];
  if (!core) {
    const kind = { movies: "movie", shows: "series" }[page];
    return { rows: [...continued, ...there.filter((row) => !kind || row.type === kind)] };
  }
  const asked = sortOut(page, there, loading);
  if (!asked.shown) return { rows: null };
  const byKey = new Map(there.map((row) => [row.key, row]));
  const shown = asked.shown.filter(({ key }) => byKey.has(key));
  // What was sorted out before the rows changed altogether says nothing about these.
  if (asked.late && !shown.length && there.length) return { rows: null };
  return {
    sure: goOnKnown && !asked.late,
    rows: [
      ...continued,
      ...shown.map(({ key, title, items }) => {
        const row = byKey.get(key);
        const ids = items.length === row.items.length ? null : new Set(items);
        const here = ids ? row.items.filter((item) => ids.has(item.id)) : row.items;
        return { key, title, ranked: row.ranked, hasMore: row.hasMore, items: loading(row) ? before(key, here) : here };
      })
    ]
  };
}

export const CurtainRows = {
  /** [changed] is told when any page may look different. Returns how to stop it. */
  watch(changed) {
    starting = starting || start();
    listeners.add(changed);
    return () => listeners.delete(changed);
  },

  async refreshContinueWatching() {
    const run = (goOnRun += 1);
    const entries = await loadContinueWatching().then((part) => part.read()).catch(() => null);
    if (!entries || run !== goOnRun) return;
    goOnKnown = true;
    goOn = entries.map((entry) => continueItemOf(entry, t("cw_next_up", "Next Up")));
    tell();
  },

  need: (keys) => shelf.need(keys),
  more: (key) => shelf.more(key),

  /** What to do with the first rows of Home once they have been written down. */
  onSaved: null,

  /** The rows of "home", "shows" or "movies", or null while it isn't known which there are. */
  page(page) {
    const kept = page === "home" ? HomeSnapshot.rows() : [];
    const { rows, sure } = rowsOf(page, new Map(kept.map((row) => [row.key, row])));
    if (!rows) return kept.length ? kept : null;
    if (sure && page === "home") HomeSnapshot.saveSoon(() => rowsOf("home").rows, (...what) => CurtainRows.onSaved?.(...what));
    return rows;
  }
};
