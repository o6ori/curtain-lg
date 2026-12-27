import { cardReason, countText, tierText } from "../../../core/streams/reasonText.js";
import { afterRules, wordAbout } from "../../../core/streams/streamRanker.js";
import { I18n } from "../../../i18n/index.js";
import { NuvioDialog } from "../../components/nuvioDialog.js";
import { escapeHtml } from "./streamScreenHelpers-01-stream-badge-limit.js";

/** The groups of the source list, why a source won, and another order for this visit: the Fire TV app's StreamListParts.kt. */
const SORTS = [
  ["BEST_MATCH", "stream_list_sort_best", "stream_list_sort_best_style"],
  ["SOURCE_ORDER", "stream_list_sort_addons", "stream_list_sort_addons_desc"],
  ["RESOLUTION_THEN_SIZE", "stream_list_sort_resolution", "stream_list_sort_resolution_desc"],
  ["QUICKEST", "stream_list_sort_quickest", "stream_list_sort_quickest_desc"]
];

/** In the row of chips "All" stands behind Refresh and the order. */
export const FIRST_FILTER = 2;

const t = (key) => I18n.t(key);
const sortText = (sort) => t((SORTS.find(([id]) => id === sort) || SORTS[0])[1]);
/** With an order of one's own there is one group only, apart from what the rules hide. */
let ordered = null;
const groupOf = (stream) => {
  const tier = wordAbout(stream)?.tier || "";
  return ordered && !tier.startsWith("HIDDEN") ? ordered : tier;
};
const titleOf = (group, count) => (group === ordered ? sortText(group) : tierText(group, count));

const endText = (total) => `${countText("stream_list_count", total)} · ${sortText(ordered)}`;

/** [total] is given for the first row of the list. The heading stands in every row; only the first row of a group shows it, also after a filter took rows away. */
export function tierHeading(stream, previous, total) {
  const group = groupOf(stream);
  if (!group) return "";
  const starts = Boolean(total) || groupOf(previous) !== group;
  return `<div class="stream-group${starts ? "" : " is-inside"}"><b dir="auto">${escapeHtml(titleOf(group, 1))}</b><span>${total ? escapeHtml(endText(total)) : ""}</span></div>`;
}

export function reasonOf(stream) {
  const text = cardReason(wordAbout(stream) || {});
  return text ? `<div class="stream-route-card-line stream-reason" dir="auto">${escapeHtml(text)}</div>` : "";
}

/** [rows] are the rows shown for [streams], in the same order. */
export function showHeadings(rows, streams) {
  const counts = {};
  streams.forEach((stream) => (counts[groupOf(stream)] = (counts[groupOf(stream)] || 0) + 1));
  rows.forEach((row, index) => {
    const heading = row.querySelector(".stream-group");
    if (!heading) return;
    const group = groupOf(streams[index]);
    heading.classList.toggle("is-inside", index > 0 && groupOf(streams[index - 1]) === group);
    heading.firstElementChild.textContent = titleOf(group, counts[group]);
    heading.lastElementChild.textContent = index ? "" : endText(streams.length);
  });
}

export function sortChip(sort) {
  ordered = sort || null;
  return `<button class="stream-route-chip focusable" data-action="sortStreams"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 3 5 7h3v7h2V7h3zm7 14v-7h-2v7h-3l4 4 4-4z"/></svg><span dir="auto">${escapeHtml(sortText(sort))}</span></button>`;
}

export function openSortDialog(screen) {
  const now = screen.listSort || "BEST_MATCH";
  const dialog = new NuvioDialog({
    title: t("stream_list_sort_title"),
    subtitle: t("stream_list_sort_subtitle"),
    initialFocusIndex: SORTS.findIndex(([id]) => id === now),
    suppressEnterUntilKeyUp: true,
    buttons: SORTS.map(([id, text, note]) => ({
      label: t(text),
      note: t(note),
      key: id,
      selected: id === now,
      onAction: () => {
        dialog.destroy();
        screen.listSort = id === "BEST_MATCH" ? null : id;
        screen.listScrollTop = 0;
        screen.streamVirtualFocusReset = true;
        void afterRules(
          () => screen.getFilteredStreams(),
          () => screen.render()
        );
      }
    })),
    onDismiss: () => {}
  });
  dialog.mount();
}
