/**
 * Curtain's own source rules (shared/, the Fire TV app's) behind the source list and auto play. The screens ask without
 * waiting, so this answers null for as long as the shared code isn't running, and they keep to add-on order.
 */
let ask = null;
let last = { from: new Set(), title: "", ordered: [] };

const whole = (value) => (value == null || value === "" || !Number.isFinite(Number(value)) ? null : Math.trunc(Number(value)));

/** Given by the shared code when it runs, and called again when a setting changed what it would answer. */
export function useStreamRules(sources) {
  ask = sources;
  last = { from: new Set(), title: "", ordered: [] };
}

/** What the rules want to know about the title, from a screen's parameters. */
export function titleOfScreen(params = {}, episode = null) {
  const at = episode || params || {};
  const contentId = params?.itemId || null;
  return {
    type: params?.itemType || null,
    contentId,
    videoId: at.videoId || contentId,
    season: whole(at.season),
    episode: whole(at.episode),
    genres: Array.isArray(params?.genres) ? params.genres.map(String) : [],
    language: params?.originalLanguage || null,
    minutes: whole(params?.runtimeMinutes)
  };
}

function rules(streams, title, question) {
  if (!ask) return null;
  try {
    return ask(streams, title, question);
  } catch (error) {
    console.warn("The source rules did not answer", error);
    return null;
  }
}

/** [streams] with the best first, then the same file from other add-ons, then what the rules would hide. Null without rules. */
export function rankStreams(streams, title) {
  if (!ask || !streams.length) return null;
  const key = JSON.stringify(title);
  // A screen asks again for the same list, also in the order it was given here.
  if (last.title === key && last.from.size === streams.length && streams.every((stream) => last.from.has(stream))) {
    return last.ordered.slice();
  }
  const answer = rules(streams, title, { purpose: "LIST" });
  if (!answer) return null;
  const places = new Set();
  answer.shown.forEach((one) => places.add(one.at));
  answer.shown.forEach((one) => one.also.forEach((at) => places.add(at)));
  answer.hidden.forEach((one) => places.add(one.at));
  streams.forEach((_, at) => places.add(at));
  last = { from: new Set(streams), title: key, ordered: [...places].map((at) => streams[at]) };
  return last.ordered.slice();
}

/** The source to play by itself: undefined without rules, null when none of [streams] should. */
export function pickStream(streams, title, question) {
  const answer = rules(streams, title, question);
  if (!answer) return undefined;
  return answer.pick == null ? null : streams[answer.pick];
}
