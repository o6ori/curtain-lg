/** A typo in a search still finds the title, as on the Fire TV (SearchViewModel.kt, ForgivingSearch.kt). */
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { catalogRepository } from "../../../data/repository/catalogRepository.js";
import { I18n } from "../../../i18n/index.js";
import { formatCatalogRowTitle } from "../home/homeUtils.js";

const CAP_MS = 4000;
const FRONT_PAGES = 2;
const SHOWN = 14;

const inTime = (promise, otherwise) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(otherwise), CAP_MS))]);
const needsMore = (catalog) => (catalog.extra || []).some((extra) => extra?.isRequired);

async function ask(target, extraArgs = {}) {
  const answer = await catalogRepository.getCatalog({ ...target, skip: 0, extraArgs }).catch(() => null);
  return answer?.status === "success" ? answer.data?.items || [] : [];
}

/** [rows], or, when nothing in them is like [query], the titles that come near it in front of them. */
export async function withNearTitles({ query, rows, targets, addons, itemLimit }) {
  const core = await inTime(SharedCore.ready(), null).catch(() => null);
  if (!core) return rows;
  const near = async (items) => (await core.nearestTitles(query, items.map((item) => String(item.name || "")))).map((at) => items[at]);
  const [looser, ...like] = await Promise.all([core.looserQueries(query), ...rows.map((row) => near(row.items))]);
  if (like.some((titles) => titles.length)) return rows;
  if (!looser.length) return rows;
  const firstPerType = targets.filter((target, at) => targets.findIndex((other) => other.type === target.type) === at);
  const found = await Promise.all(
    firstPerType.map(async (target) => {
      const pages = (addons.find((addon) => addon.baseUrl === target.addonBaseUrl)?.catalogs || [])
        .filter((page) => page.apiType === target.type && !needsMore(page))
        .slice(0, FRONT_PAGES)
        .map((page) => ask({ ...target, catalogId: page.id, catalogName: page.name }));
      const answers = await inTime(Promise.all([...pages, ...looser.map((search) => ask(target, { search }))]), []);
      const items = (await near([...new Map(answers.flat().map((item) => [item.id, item])).values()])).slice(0, SHOWN);
      return items.length ? { target, items } : null;
    })
  );
  const note = I18n.t("search_near_matches", [query], { fallback: `Close matches for “${query}”` });
  const nearRows = found.filter(Boolean).map(({ target, items }) => ({
    ...target,
    title: formatCatalogRowTitle(target.catalogName, target.type),
    subtitle: note,
    stateKey: `near|${target.type}`,
    initialItems: items,
    items: items.slice(0, itemLimit),
    hasMore: false,
    supportsSkip: false,
    nextSkip: 0
  }));
  return [...nearRows, ...rows];
}
