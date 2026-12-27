const LONGEST_TEXT = 32 * 1024 * 1024;
const BEGINNING = 64 * 1024;

/** A channel's stream has no end: only its beginning is read, which is enough to tell that it is one. */
const isStream = (response) =>
  /^(video\/|audio\/(?!.*mpegurl))/i.test(response.headers.get("content-type") || "") ||
  Number(response.headers.get("content-length") || 0) > LONGEST_TEXT;

async function beginning(response) {
  const reader = response.body?.getReader?.();
  if (!reader) return "";
  let text = "";
  const decoder = new TextDecoder();
  while (text.length < BEGINNING) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  reader.cancel().catch(() => {});
  return text;
}

/** How the shared code asks the network: resolves with { status, headers, text } and rejects when there is no answer. */
export async function sharedAsk(verb, url, headers, kind, content, limitMs) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), limitMs || 30_000);
  try {
    const response = await fetch(url, {
      method: verb,
      headers: kind ? { ...headers, "Content-Type": kind } : headers,
      body: content == null ? undefined : content,
      signal: stop.signal,
      credentials: "omit"
    });
    const given = {};
    response.headers.forEach((value, name) => {
      given[name] = value;
    });
    const text = isStream(response) ? await beginning(response) : await response.text();
    return { status: response.status, headers: given, text };
  } finally {
    clearTimeout(timer);
  }
}
