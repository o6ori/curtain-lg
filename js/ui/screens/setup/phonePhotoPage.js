/** The phone's page for a profile picture: choose a photo, move and zoom it in a circle, send it. Loads nothing from elsewhere. */
import { h, pageDirAttrs } from "../settings/phonePages/phonePageHelpers.js";
import { STYLE } from "./phoneSetupPage.js";

const OWN_STYLE = `
input[type=file] { position: absolute; width: 1px; height: 1px; opacity: 0; }
.pick { display: block; margin: 0; padding: 14px; text-align: center; font-size: 1rem; font-weight: 600; border-radius: 10px; background: #2a2a30; color: #f5f5f7; }
input:focus-visible + .pick { outline: 3px solid #7aa7ff; outline-offset: 2px; }
#edit { margin-top: 16px; } #edit[hidden] { display: none; }
canvas { display: block; width: 100%; max-width: 300px; margin: 0 auto 12px; border-radius: 50%; background: #0b0b0d; touch-action: none; cursor: move; }
input[type=range] { padding: 0; border: 0; }`;

// Runs in the phone's browser. The picture is made here, so only a small square leaves the phone.
const SCRIPT = `
const SIZE = 400, el = id => document.getElementById(id), canvas = el('photo'), draw = canvas.getContext('2d');
let image = null, x = 0, y = 0;
const say = word => { el('note').textContent = word ? words[word] : ''; };
const scale = () => Math.max(SIZE / image.naturalWidth, SIZE / image.naturalHeight) * el('zoom').value;
function paint() {
  const w = image.naturalWidth * scale(), h = image.naturalHeight * scale();
  x = Math.min(0, Math.max(SIZE - w, x)); y = Math.min(0, Math.max(SIZE - h, y));
  draw.fillStyle = '#fff'; draw.fillRect(0, 0, SIZE, SIZE); draw.drawImage(image, x, y, w, h);
}
function zoomTo(value) {
  const before = scale(); el('zoom').value = value; const by = scale() / before;
  x = SIZE / 2 - (SIZE / 2 - x) * by; y = SIZE / 2 - (SIZE / 2 - y) * by; paint();
}
el('file').onchange = () => {
  const file = el('file').files[0]; if (!file) return;
  const next = new Image(), reader = new FileReader();
  next.onload = () => {
    image = next; last = 1; el('zoom').value = 1; el('edit').hidden = false; say('');
    x = (SIZE - image.naturalWidth * scale()) / 2; y = (SIZE - image.naturalHeight * scale()) / 2; paint();
  };
  next.onerror = reader.onerror = () => say('unreadable');
  reader.onload = () => { next.src = reader.result; };
  reader.readAsDataURL(file);
};
let last = 1;
el('zoom').oninput = () => { const value = el('zoom').value; el('zoom').value = last; zoomTo(value); last = value; };
const fingers = new Map(); let apart = 0;
const distance = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 2) apart = distance(); };
canvas.onpointermove = e => {
  const was = fingers.get(e.pointerId); if (!was) return;
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (fingers.size === 2) { const now = distance(); if (apart) { zoomTo(Math.min(4, Math.max(1, last * now / apart))); last = Number(el('zoom').value); } apart = now; return; }
  const by = SIZE / canvas.clientWidth; x += (e.clientX - was.x) * by; y += (e.clientY - was.y) * by; paint();
};
canvas.onpointerup = canvas.onpointercancel = e => { fingers.delete(e.pointerId); apart = 0; };
el('send').onclick = async () => {
  el('send').disabled = true; say('working');
  try {
    const answer = await fetch('api/photo', { method: 'POST', body: JSON.stringify({ photo: canvas.toDataURL('image/jpeg', 0.85) }) });
    if (!answer.ok) throw 0;
    say((await answer.json()).done ? 'sent' : 'unreadable');
  } catch (e) { say('closed'); }
  el('send').disabled = false;
};`;

export function buildPhotoPage({ t, locale }) {
  const s = (key) => h(t(key));
  const words = { working: t("setup_web_working"), closed: t("setup_web_closed"), unreadable: t("profile_photo_unreadable"), sent: t("profile_photo_sent") };
  return `<!DOCTYPE html>
<html ${pageDirAttrs(locale)}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="referrer" content="no-referrer">
<title>${s("profile_photo_title")}</title>
<style>${STYLE}${OWN_STYLE}</style>
</head>
<body>
<main>
<header><h1>${s("profile_photo_title")}</h1><p>${s("profile_photo_stays")}</p></header>
<section>
<input type="file" id="file" accept="image/*"><label class="pick" for="file">${s("profile_photo_pick")}</label>
<div id="edit" hidden>
<canvas id="photo" width="400" height="400"></canvas>
<p>${s("profile_photo_move")}</p>
<label for="zoom">${s("profile_photo_zoom")}</label><input type="range" id="zoom" min="1" max="4" step="0.01" value="1">
<button id="send">${s("setup_web_send")}</button>
</div>
<p class="note" id="note" role="status"></p>
</section>
</main>
<script>const words = ${JSON.stringify(words).replace(/</g, "\\u003c")};${SCRIPT}</script>
</body>
</html>`;
}
