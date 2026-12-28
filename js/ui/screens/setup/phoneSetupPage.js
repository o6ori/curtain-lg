/** The page behind the code, as SetupWebPage.kt makes it: one card for each part. Loads nothing from elsewhere. */
import { h, pageDirAttrs } from "../settings/phonePages/phonePageHelpers.js";
import { ANSWERS } from "./phoneSetupAnswers.js";

export const STYLE = `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0b0b0d; color: #f5f5f7; line-height: 1.5; padding: 24px 16px 64px; }
main { max-width: 560px; margin: 0 auto; display: grid; gap: 16px; }
h1 { font-size: 1.6rem; margin-bottom: 4px; }
h2 { font-size: 1.1rem; margin-bottom: 4px; }
section { background: #17171a; border-radius: 16px; padding: 20px; }
p, label { color: #b4b4ba; font-size: .95rem; }
label { display: block; margin-top: 14px; }
input, select { width: 100%; margin-top: 6px; padding: 14px; font-size: 16px; border-radius: 10px; border: 1px solid #55555e; background: #0b0b0d; color: #f5f5f7; }
button { width: 100%; margin-top: 12px; padding: 14px; font-size: 1rem; font-weight: 600; border: 0; border-radius: 10px; background: #f5f5f7; color: #0b0b0d; }
button:disabled { opacity: .45; }
:focus-visible { outline: 3px solid #7aa7ff; outline-offset: 2px; }
ul { list-style: none; } li { padding: 10px 0; border-bottom: 1px solid #2a2a30; overflow-wrap: anywhere; }
a { color: #9dbdff; }
.small { display: flex; gap: 8px; } .small button { width: auto; flex: 1; margin-top: 8px; padding: 10px 6px; font-size: .9rem; background: #2a2a30; color: #f5f5f7; }
.note { margin-top: 10px; min-height: 1.4em; color: #f5f5f7; }`;

// Runs in the phone's browser. Every part posts to /api/<its name>.
const SCRIPT = `
const el = id => document.getElementById(id);
const say = (id, word) => { const e = el(id + '-note'); if (e) e.textContent = words[word] || ''; };
async function ask(path, body) {
  const r = await fetch(path, body === undefined ? undefined : { method: 'POST', body: JSON.stringify(body) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
const row = (list, text) => { const li = document.createElement('li'); li.textContent = text; list.append(li); };
let byPassword = [];
function askedFor() {
  const signIn = byPassword.includes(el('service').value);
  el('user-part').hidden = !signIn;
  document.querySelector('label[for=key]').textContent = signIn ? words.password : words.key;
}
if (el('service')) el('service').onchange = askedFor;
async function refresh() {
  if (el('manage')) await manage();
  const s = await ask('/api/state');
  if (el('service')) {
    const chosen = el('service').value; el('service').replaceChildren();
    s.services.forEach(x => el('service').add(new Option(x.name + (x.connected ? ' (' + words.connected + ')' : ''), x.id)));
    if (chosen) el('service').value = chosen;
    byPassword = s.services.filter(x => x.byPassword).map(x => x.id); askedFor();
  }
  if (el('ai-service')) {
    const chosen = el('ai-service').value; el('ai-service').replaceChildren();
    (s.ai || []).forEach(x => el('ai-service').add(new Option(x.name + (x.connected ? ' (' + words.connected + ')' : ''), x.id)));
    if (chosen) el('ai-service').value = chosen;
  }
  for (const [id, names] of Object.entries(s.lists || {})) if (el(id)) { el(id).replaceChildren(); names.forEach(x => row(el(id), x)); }
  s.saved.forEach(id => { if (el(id)) el(id).placeholder = words.keySaved; });
}
async function manage() {
  const { addons } = await ask('/api/addons'); el('manage').replaceChildren();
  addons.forEach((addon, at) => {
    row(el('manage'), addon.name + (addon.on ? '' : ' (' + words.off + ')'));
    const line = document.createElement('div'); line.className = 'small'; el('manage').lastChild.append(line);
    [['up', words.up], [addon.on ? 'off' : 'on', addon.on ? words.turnOff : words.turnOn], ['remove', words.remove]].forEach(([change, text]) => {
      const button = document.createElement('button'); button.textContent = text; button.disabled = change === 'up' && at === 0;
      button.setAttribute('aria-label', text + ': ' + addon.name);
      button.onclick = async () => {
        if (change === 'remove' && !confirm(words.sure + ' ' + addon.name)) return;
        line.querySelectorAll('button').forEach(b => b.disabled = true);
        try { await ask('/api/addons', { at, name: addon.name, change }); await manage(); } catch (e) { say('link', 'closed'); }
      };
      line.append(button);
    });
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function send(id) {
  const signIn = id === 'key' && !el('user-part').hidden;
  const input = el(id), value = signIn ? input.value : input.value.trim(); if (!value) { input.focus(); return; }
  if (signIn && !el('user').value.trim()) { el('user').focus(); return; }
  const button = el(id + '-send'); button.disabled = true; say(id, 'working');
  try {
    let answer = (await ask('/api/' + id, { value, service: (el(id === 'ai' ? 'ai-service' : 'service') || {}).value || '', user: signIn ? el('user').value : undefined })).answer; say(id, answer);
    while (answer === 'ASK_ON_TV') { await wait(1500); answer = (await ask('/api/addon')).answer; }
    say(id, answer);
    if (['SAVED', 'SAVED_NO_PAID_PLAN', 'ADDED', 'PLAYING', 'PIN_REMOVED'].includes(answer)) input.value = '';
    if (answer !== 'PLAYING') await refresh();
  } catch (e) { say(id, 'closed'); }
  button.disabled = false;
}
document.querySelectorAll('[data-field]').forEach(input => {
  el(input.id + '-send').onclick = () => send(input.id);
  input.onkeydown = e => { if (e.key === 'Enter') send(input.id); };
});
if (el('anilist-open')) el('anilist-open').onclick = () => {
  const number = el('anilist-number').value.replace(/[^0-9]/g, ''); if (!number) { el('anilist-number').focus(); return; }
  window.open('https://anilist.co/api/v2/oauth/authorize?client_id=' + number + '&response_type=token', '_blank', 'noreferrer');
};
refresh().catch(() => {});`;

const link = (address) => `<p><a href="https://${address}" target="_blank" rel="noreferrer">${address}</a></p>`;

/** [sections] says which parts there are, in this order: services, links (or addons, to change them too), sports, games, tmdb, scores, warnings, ai, trackers (or trakt or simkl alone), anilist. */
export function buildPhoneSetupPage({ t, locale, sections, title = t("setup_phone_title") }) {
  const s = (key) => h(t(key));
  const field = (id, label, button, secret) => `
<label for="${id}">${s(label)}</label>
<input id="${id}" data-field type="${secret ? "password" : "url"}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false">
<button id="${id}-send">${s(button)}</button>
<p class="note" id="${id}-note" role="status"></p>`;
  const card = (name, content) => `<section><h2>${s(`setup_web_${name}`)}</h2><p>${s(`setup_web_${name}_body`)}</p>${content}</section>`;
  const key = (name, before = "") => card(name, before + field(name, "setup_web_key", "setup_web_save", true));
  const trakt =
    `<h3>Trakt</h3><p>${s("setup_web_trakt_body")}</p>${link("app.trakt.tv/settings/apps/api")}<p>${s("setup_web_redirect")} <code>urn:ietf:wg:oauth:2.0:oob</code></p>` +
    field("trakt", "setup_web_client_id", "setup_web_save", true);
  const simkl = `<h3>Simkl</h3><p>${s("setup_web_simkl_body")}</p>${link("simkl.com/settings/developer/new/")}` + field("simkl", "setup_web_client_id", "setup_web_save", true);
  const cards = {
    services: () =>
      card("services", `<label for="service">${s("setup_web_service")}</label><select id="service"></select><div id="user-part" hidden><label for="user">${s("lg_linksnappy_user")}</label><input id="user" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"><p class="note">${s("lg_linksnappy_untried")}</p></div>` + field("key", "setup_web_key", "setup_web_connect", true)),
    links: () => card("links", `<ul id="addons"></ul>${field("link", "setup_web_link", "setup_web_send", false)}`),
    addons: () => card("links", field("link", "setup_web_link", "setup_web_send", false) + '<ul id="manage"></ul>'),
    sports: () => card("sports", `<ul id="sports-links"></ul>${field("sports", "setup_web_link", "setup_web_save", false)}`),
    games: () => key("games", link("highlightly.net/login")),
    tmdb: () => key("tmdb"),
    scores: () => key("scores"),
    warnings: () => key("warnings"),
    ai: () => key("ai", `<label for="ai-service">${s("setup_web_service")}</label><select id="ai-service"></select>`),
    pin: () => card("pin", field("pin", "setup_web_key", "setup_web_pin_remove", true)),
    trackers: () => card("trackers", trakt + simkl),
    trakt: () => `<section>${trakt}</section>`,
    simkl: () => `<section>${simkl}</section>`,
    anilist: () =>
      card(
        "anilist",
        `${link("anilist.co/settings/developer")}<p>${s("setup_web_redirect")} <code>https://anilist.co/api/v2/oauth/pin</code></p>` +
          `<label for="anilist-number">${s("setup_web_anilist_number")}</label><input id="anilist-number" inputmode="numeric" autocomplete="off">` +
          `<button id="anilist-open">${s("setup_web_anilist_open")}</button>` +
          field("anilist", "setup_web_anilist_token", "setup_web_connect", true)
      )
  };
  const words = Object.fromEntries(
    [
      ...ANSWERS.map((answer) => [answer, `setup_web_${answer.toLowerCase().replace("saved_no_paid_plan", "no_paid_plan")}`]),
      ["working", "setup_web_working"],
      ["closed", "setup_web_closed"],
      ["connected", "setup_web_connected"],
      ["keySaved", "setup_web_key_saved"],
      ["key", "setup_web_key"],
      ["password", "lg_linksnappy_password"],
      ["off", "addons_badge_disabled"],
      ["up", "lg_addons_phone_up"],
      ["turnOn", "lg_addons_phone_on"],
      ["turnOff", "lg_addons_phone_off"],
      ["remove", "lg_addons_phone_remove"],
      ["sure", "addon_delete_confirm_title"]
    ].map(([word, name]) => [word, t(name)])
  );
  return `<!DOCTYPE html>
<html ${pageDirAttrs(locale)}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="referrer" content="no-referrer">
<title>${h(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<main>
<header><h1>${h(title)}</h1><p>${s("setup_web_intro")}</p></header>
${sections.map((name) => cards[name]()).join("\n")}
</main>
<script>const words = ${JSON.stringify(words).replace(/</g, "\\u003c")};${SCRIPT}</script>
</body>
</html>`;
}
