/** The remote on the phone (RemoteWebPage.kt). It loads nothing from elsewhere. */
import { h, pageDirAttrs } from "../../ui/screens/settings/phonePages/phonePageHelpers.js";

export function buildRemotePage({ t, locale }) {
  const s = (key) => h(t(key));
  const words = Object.fromEntries(["closed", "searching", "none", "opened", "busy", "idle"].map((word) => [word, t(`remote_web_${word}`)]));
  const key = (name, sign, label) => `<button data-key="${name}" class="${name}" aria-label="${s(label)}">${sign}</button>`;
  return `<!DOCTYPE html>
<html ${pageDirAttrs(locale)}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
<meta name="referrer" content="no-referrer">
<title>${s("remote_title")}</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0b0b0d; color: #f5f5f7; padding: 16px 16px 48px; touch-action: manipulation; }
main { max-width: 420px; margin: 0 auto; display: grid; gap: 20px; }
form { display: flex; gap: 10px; }
input { flex: 1; min-width: 0; padding: 14px; font-size: 16px; border-radius: 12px; border: 1px solid #55555e; background: #17171a; color: #f5f5f7; }
button { min-height: 56px; border: 0; border-radius: 14px; background: #26262b; color: #f5f5f7; font-size: 1.15rem; font-weight: 600; user-select: none; -webkit-user-select: none; }
button:active { background: #f5f5f7; color: #0b0b0d; }
form button { padding: 0 18px; background: #f5f5f7; color: #0b0b0d; }
:focus-visible { outline: 3px solid #7aa7ff; outline-offset: 2px; }
.pad { direction: ltr; display: grid; grid-template: repeat(3, 84px) / repeat(3, 1fr); gap: 10px; }
.pad button { font-size: 1.6rem; }
.UP { grid-area: 1 / 2; } .LEFT { grid-area: 2 / 1; } .OK { grid-area: 2 / 2; } .RIGHT { grid-area: 2 / 3; } .DOWN { grid-area: 3 / 2; } .BACK { grid-area: 3 / 1; font-size: 1rem !important; }
.play { direction: ltr; display: grid; grid-template-columns: 1fr 1.4fr 1fr; gap: 10px; }
#note { min-height: 1.4em; color: #b4b4ba; }
#titles { display: grid; gap: 8px; } #titles button { width: 100%; padding: 12px 16px; text-align: start; font-size: 1rem; overflow-wrap: anywhere; }
</style>
</head>
<body>
<main>
<form id="search"><input id="words" maxlength="120" placeholder="${s("remote_web_search")}" aria-label="${s("remote_web_search")}" autocomplete="off" enterkeyhint="search"><button>${s("remote_web_search_go")}</button></form>
<p id="note" role="status"></p>
<div id="titles"></div>
<div class="pad">
${key("UP", "▲", "remote_web_up")}${key("LEFT", "◀", "remote_web_left")}${key("OK", "OK", "remote_web_ok")}${key("RIGHT", "▶", "remote_web_right")}${key("DOWN", "▼", "remote_web_down")}${key("BACK", s("remote_web_back"), "remote_web_back")}
</div>
<div class="play">
<button data-seek="-10" aria-label="${s("remote_web_rewind")}">−10</button>
<button id="play">${s("remote_web_play")}</button>
<button data-seek="30" aria-label="${s("remote_web_forward")}">+30</button>
</div>
</main>
<script>
const words = ${JSON.stringify(words).replace(/</g, "\\u003c")}, el = id => document.getElementById(id);
const say = word => { el('note').textContent = words[word] || ''; };
async function act(command) {
  try {
    const r = await fetch('/api/do', { method: 'POST', body: JSON.stringify(command) });
    if (!r.ok) throw 0;
    return (await r.json()).done;
  } catch (e) { say('closed'); return null; }
}
// Holding a direction repeats it, as on a remote.
document.querySelectorAll('[data-key]').forEach(b => {
  const key = b.dataset.key, repeats = !['OK', 'BACK'].includes(key); let timer;
  const press = () => act({ do: 'key', key });
  const stop = () => { clearTimeout(timer); timer = 0; };
  b.onpointerdown = e => { e.preventDefault(); say(''); press(); if (repeats) { const again = () => { press(); timer = setTimeout(again, 140); }; timer = setTimeout(again, 450); } };
  b.onpointerup = b.onpointercancel = b.onpointerleave = stop;
  b.oncontextmenu = e => e.preventDefault();
  b.onclick = e => { if (e.detail === 0) press(); };
});
const play = async command => { say(await act(command) === false ? 'idle' : ''); };
document.querySelectorAll('[data-seek]').forEach(b => b.onclick = () => play({ do: 'seek', seconds: +b.dataset.seek }));
el('play').onclick = () => play({ do: 'playPause' });
let round = 0;
el('search').onsubmit = async e => {
  e.preventDefault(); const value = el('words').value.trim(); if (!value) return;
  el('words').blur(); el('titles').replaceChildren(); const mine = ++round; say('searching');
  const done = await act({ do: 'text', value }); if (done === null) return; if (!done) { say('busy'); return; }
  for (let i = 0; i < 10 && mine === round; i++) {
    await new Promise(r => setTimeout(r, 1000));
    let titles; try { const r = await fetch('/api/titles'); if (!r.ok) throw 0; titles = (await r.json()).titles; } catch (e) { say('closed'); return; }
    if (mine !== round) return;
    if (titles.length) say('');
    el('titles').replaceChildren(...titles.map(t => {
      const b = document.createElement('button'); b.textContent = t.name + (t.year ? ' (' + t.year + ')' : '');
      b.onclick = async () => { round++; say(await act({ do: 'open', type: t.type, id: t.id }) ? 'opened' : 'busy'); el('titles').replaceChildren(); };
      return b;
    }));
  }
  if (mine === round && !el('titles').children.length) say('none');
};
act({ do: 'hello' });
</script>
</body>
</html>`;
}
