/** The report, to read on the phone and to copy. The phone reaches the TV without https, where a page may only copy a selection. */
import { STYLE } from "../../setup/phoneSetupPage.js";
import { h } from "./phonePageHelpers.js";

export function buildReportPage({ t, dirAttrs, extra: { report } }) {
  return `<!DOCTYPE html>
<html ${dirAttrs}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${h(t("report_panel_title"))}</title>
<style>${STYLE}
textarea { width: 100%; height: 55vh; margin-top: 12px; padding: 12px; font: 13px/1.5 monospace; border-radius: 10px; border: 1px solid #55555e; background: #0b0b0d; color: #f5f5f7; }</style>
</head>
<body>
<main><header><h1>${h(t("report_panel_title"))}</h1><p>${h(t("lg_report_read"))}</p></header>
<section>
<textarea id="report" dir="ltr" readonly>${h(report)}</textarea>
<button id="copy">${h(t("lg_report_copy"))}</button>
<p class="note" id="note" role="status"></p>
</section></main>
<script>
document.getElementById('copy').onclick = () => {
  const report = document.getElementById('report');
  report.focus(); report.setSelectionRange(0, report.value.length);
  if (document.execCommand('copy')) document.getElementById('note').textContent = ${JSON.stringify(t("lg_report_copied")).replace(/</g, "\\u003c")};
};
</script>
</body>
</html>`;
}
