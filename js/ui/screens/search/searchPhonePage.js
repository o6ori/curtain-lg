/** The phone's page for a search: one field, and the TV searches as it is typed in. */
import { h, pageDirAttrs } from "../settings/phonePages/phonePageHelpers.js";
import { STYLE } from "../setup/phoneSetupPage.js";

const SCRIPT = `
const el = id => document.getElementById(id); let timer = 0, sending = Promise.resolve();
const send = done => { clearTimeout(timer); const text = el('text').value; sending = sending.then(async () => {
  try { const answer = await fetch('api/text', { method: 'POST', body: JSON.stringify({ text, done }) }); if (!answer.ok) throw 0; el('note').textContent = done ? words.sent : ''; }
  catch (e) { el('note').textContent = words.closed; }
}); };
el('text').oninput = () => { clearTimeout(timer); timer = setTimeout(() => send(false), 250); };
el('form').onsubmit = e => { e.preventDefault(); el('text').blur(); send(true); };
el('text').focus();`;

export function buildSearchPage({ t, locale, text }) {
  const s = (key) => h(t(key));
  const words = { closed: t("setup_web_closed"), sent: t("search_phone_sent") };
  return `<!DOCTYPE html>
<html ${pageDirAttrs(locale)}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="referrer" content="no-referrer">
<title>${s("nav_search")}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<header><h1>${s("nav_search")}</h1><p>${s("search_phone_intro")}</p></header>
<section>
<form id="form">
<label for="text">${s("search_phone_field")}</label>
<input id="text" type="search" enterkeyhint="search" autocomplete="off" value="${h(text)}">
<button>${s("search_phone_show")}</button>
</form>
<p class="note" id="note" role="status"></p>
</section>
</main>
<script>const words = ${JSON.stringify(words).replace(/</g, "\\u003c")};${SCRIPT}</script>
</body>
</html>`;
}
