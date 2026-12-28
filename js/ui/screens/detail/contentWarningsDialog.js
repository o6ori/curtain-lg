/** What viewers warn about in a title (ContentWarningsDialog.kt). */
import { ContentWarnings } from "../../../core/warnings/contentWarnings.js";
import { I18n } from "../../../i18n/index.js";
import { NuvioDialog } from "../../components/nuvioDialog.js";
import { focusWithoutScroll } from "../../navigation/focusWithoutScroll.js";

const t = (key, params) => I18n.t(key, params || {});
const PROBLEMS = { KEY_REFUSED: "content_warnings_key_refused", TOO_MANY: "content_warnings_too_many", UNREACHABLE: "content_warnings_unreachable" };
const SCROLL = 260;

const make = (className, text) => {
  const node = document.createElement("div");
  node.className = className;
  node.textContent = text;
  return node;
};

function row({ topic, yes, no }) {
  const line = make("dw-row", "");
  const all = yes + no;
  line.append(make("dw-topic", topic.charAt(0).toUpperCase() + topic.slice(1)), make("dw-votes", t(all === 1 ? "content_warnings_votes_one" : "content_warnings_votes_other", [yes, all])));
  return line;
}

export function openContentWarnings({ title, imdbId, closed }) {
  const list = make("dw-list", t("content_warnings_loading"));
  list.tabIndex = -1;
  const body = make("dw-body", "");
  // The service asks for these exact words on every screen that shows its answers.
  body.append(list, make("dw-from", "Powered by DoesTheDogDie.com"));
  const close = () => {
    dialog.destroy();
    closed();
  };
  const dialog = new NuvioDialog({
    title: t("content_warnings_title"),
    subtitle: title,
    widthVw: 100,
    usePlatformDefaultWidth: false,
    panelClassName: "detail-synopsis-dialog",
    content: () => body,
    onVerticalNavigate: (direction) => {
      list.scrollTop += direction * SCROLL;
      return true;
    },
    onDismiss: close
  });
  dialog.mount(document.body);
  focusWithoutScroll(list);
  void ContentWarnings.of(imdbId)
    .catch(() => ({ problem: "UNREACHABLE" }))
    .then(({ problem, warnings }) => {
      if (problem || !warnings.length) {
        list.textContent = t(problem ? PROBLEMS[problem] : "content_warnings_none");
        return;
      }
      list.textContent = "";
      list.append(...warnings.map(row));
    });
  return dialog;
}
