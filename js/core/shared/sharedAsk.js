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

/** What only the page knows or does (shared/src/lg/PageAsk.kt), asked as if it were on the network. */
async function askPage(what, content) {
  const [, kind, type, id] = what.match(/^curtain:(\w+)(?:\/([^/]+)\/(.+))?$/) || [];
  if (kind === "meta") {
    const { metaRepository } = await import("../../data/repository/metaRepository.js");
    const { showOf } = await import("./sharedShapes.js");
    const answer = await metaRepository.getMetaFromAllAddons(decodeURIComponent(type), decodeURIComponent(id));
    return answer?.status === "success" && answer.data ? { status: 200, headers: {}, text: JSON.stringify(showOf(answer.data)) } : { status: 404, headers: {}, text: "" };
  }
  const { setPosterMark } = await import("../../ui/components/posterOptionsMenu.js");
  const { on, name, ...title } = JSON.parse(content);
  const done = await setPosterMark({ ...title, title: name }, kind, on);
  return { status: done ? 200 : 409, headers: {}, text: "" };
}

/** The AI services answer pages, but not all of them; the helper gets through to each. */
const ASKED = /^https:\/\/(openrouter\.ai|generativelanguage\.googleapis\.com|api\.(groq|openai|anthropic)\.com)\//i;

/** Pages may neither send nor read cookies themselves, and these services don't answer pages of others. */
const throughHelper = (url, headers) => Boolean(headers?.Cookie) || ASKED.test(url) || /^https:\/\/(www\.)?(deepbrid|linksnappy|doesthedogdie)\.com\//i.test(url);

async function askThroughHelper(verb, url, headers, kind, content, limitMs) {
  const { PluginServiceClient } = await import("../../platform/pluginServiceClient.js");
  const { status, headers: given, body, url: led } = await PluginServiceClient.fetch({
    url,
    method: verb,
    headers: kind ? { ...headers, "Content-Type": kind } : { ...headers },
    body: content == null ? undefined : content,
    timeoutMs: limitMs || 30_000
  });
  if (!status) throw new Error("No answer");
  return { status, headers: given, text: body, url: led };
}

/** How the shared code asks the network: resolves with { status, headers, text, url } and rejects when there is no answer. */
export async function sharedAsk(verb, url, headers, kind, content, limitMs) {
  if (url.startsWith("curtain:")) return askPage(url, content);
  if (throughHelper(url, headers)) {
    try {
      return await askThroughHelper(verb, url, headers, kind, content, limitMs);
    } catch (problem) {
      // Where a cookie is at stake the page itself can't help; else it may still be let in.
      if (headers?.Cookie || !(ASKED.test(url) || /deepbrid|doesthedogdie/i.test(url))) throw problem;
    }
  }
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
    return { status: response.status, headers: given, text, url: response.url || undefined };
  } finally {
    clearTimeout(timer);
  }
}
