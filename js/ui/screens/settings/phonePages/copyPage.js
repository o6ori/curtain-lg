/** The phone's side of a copy: downloading the TV's, or sending one back. In pieces, because the TV's helper takes 1 MB at a time. */
import { STYLE } from "../../setup/phoneSetupPage.js";
import { h } from "./phonePageHelpers.js";

export const PIECE = 200_000;

const SAVE = `
button.onclick = async () => {
  button.disabled = true; note.textContent = words.working;
  try {
    const { pieces, name } = await ask('/api/copy');
    const parts = [];
    for (let at = 0; at < pieces; at++) parts.push((await ask('/api/copy', { at })).text);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(parts, { type: 'application/json' })); link.download = name;
    document.body.append(link); link.click(); link.remove();
    note.textContent = '';
  } catch (e) { note.textContent = words.closed; }
  button.disabled = false;
};`;

const SEND = `
button.onclick = () => file.click();
file.onchange = async () => {
  const chosen = file.files[0]; if (!chosen) return;
  button.disabled = true; note.textContent = words.working;
  try {
    const text = await chosen.text(), pieces = Math.ceil(text.length / ${PIECE});
    let answer = '';
    for (let at = 0; at < pieces && answer !== 'WRONG'; at++) answer = (await ask('/api/copy', { at, pieces, text: text.slice(at * ${PIECE}, (at + 1) * ${PIECE}) })).answer;
    note.textContent = answer === 'TAKEN' ? words.sent : words.wrong;
  } catch (e) { note.textContent = words.closed; }
  file.value = ''; button.disabled = false;
};`;

export function buildCopyPage({ t, dirAttrs, extra: { saving } }) {
  const words = { working: t("setup_web_working"), closed: t("lg_backup_web_closed"), sent: t("lg_backup_web_sent"), wrong: t("lg_backup_web_wrong") };
  return `<!DOCTYPE html>
<html ${dirAttrs}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${h(t("backup_title"))}</title>
<style>${STYLE}</style>
</head>
<body>
<main><header><h1>${h(t("backup_title"))}</h1></header>
<section>
${saving ? `<p>${h(t("lg_backup_web_save_sub"))}</p>` : '<input id="file" type="file" accept=".json,application/json" hidden>'}
<button id="button">${h(t(saving ? "lg_backup_web_save" : "lg_backup_web_send"))}</button>
<p class="note" id="note" role="status"></p>
</section></main>
<script>
const words = ${JSON.stringify(words).replace(/</g, "\\u003c")};
const button = document.getElementById('button'), note = document.getElementById('note'), file = document.getElementById('file');
async function ask(path, body) {
  const r = await fetch(path, body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
${saving ? SAVE : SEND}
</script>
</body>
</html>`;
}
