/** What went wrong since the app was opened, as text that can be passed on. */

/** Takes out what says who somebody is, what they watch and how to get at their services. */
export function withoutPrivate(text) {
  return String(text)
    .replace(/\b[a-z][a-z0-9+.-]*:(\/\/|\?)[^\s"'<>)\]]+/gi, "[link]")
    .replace(/[^\s"'<>@]+@[^\s"'<>@]+\.[a-z]{2,}/gi, "[mail]")
    .replace(/\b\d{1,3}(\.\d{1,3}){3}(:\d+)?\b/g, "[address]")
    .replace(/\b(www\.)?([a-z0-9-]+\.)+(com|net|org|io|tv|app|me|dev|fun|xyz|to|cc|co)\b(\/[^\s"'<>]*)?/gi, "[link]")
    .replace(/\btt\d{5,}(:\d+)*/g, "[title]")
    .replace(/("?(?:title|name|query|episode|show|filename|email)"?\s*[:=]\s*)("[^"]*"|'[^']*')/gi, '$1"[left out]"')
    .replace(/[A-Za-z0-9_+/=-]{20,}/g, (word) => (/\d/.test(word) ? "[hidden]" : word));
}

export function problemReport({ version, tv, events, now = new Date() }) {
  const lines = events.map(({ isoTime, level, message }) => `${isoTime.slice(11, 19)} ${level} ${withoutPrivate(message)}`);
  return [`Curtain for LG TVs ${version}`, tv, now.toISOString(), "", ...lines].join("\n");
}
