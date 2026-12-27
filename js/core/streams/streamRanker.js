/**
 * Curtain's own source rules (shared/, the Fire TV app's) behind the source list and auto play. For as long as the shared
 * code isn't running there are none, and the screens keep to add-on order. It runs beside the page, so its answer comes a
 * moment later: what needs it goes through [withRules] or [afterRules], and what is drawn meanwhile hears of [onRules].
 */
import { streamOf } from "../shared/sharedShapes.js";

const KEPT = 16;
const MOST_ROUNDS = 6;
let ask = null;
/** The answers that came, by what was asked, and those on their way. */
const answers = new Map();
const coming = new Map();
/** What [withRules] is waiting for while it tries. */
let missing = null;
let missed = 0;
const listeners = new Set();
let last = { from: new Set(), title: "", ordered: [], great: false };
// Why a source stands where it does, for as long as the source is there.
const said = new WeakMap();

const whole = (value) => (value == null || value === "" || !Number.isFinite(Number(value)) ? null : Math.trunc(Number(value)));

/** Given by the shared code when it runs, and called again when a setting changed what it would answer. */
export function useStreamRules(sources) {
  ask = sources;
  answers.clear();
  coming.clear();
  last = { from: new Set(), title: "", ordered: [], great: false };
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
  const list = streams.map(streamOf);
  const key = JSON.stringify([list, title, question]);
  if (answers.has(key)) return answers.get(key);
  if (!coming.has(key)) {
    let given;
    try {
      given = ask(list, title, question);
    } catch (error) {
      console.warn("The source rules did not answer", error);
      return null;
    }
    if (typeof given?.then !== "function") return given;
    const answered = given
      .catch((error) => {
        console.warn("The source rules did not answer", error);
        return null;
      })
      .then((answer) => {
        // Another setting, and the question is a new one.
        if (coming.get(key) !== answered) return;
        coming.delete(key);
        answers.set(key, answer);
        if (answers.size > KEPT) answers.delete(answers.keys().next().value);
        if (answered.drawn) listeners.forEach((tell) => tell());
      });
    coming.set(key, answered);
  }
  missed += 1;
  if (missing) missing.add(coming.get(key));
  else coming.get(key).drawn = true;
  return null;
}

/** Grows whenever something was asked that has no answer yet: what was made meanwhile should not be kept. */
export const missedRules = () => missed;

/** [tell] is told when an answer came that something was drawn without. */
export function onRules(tell) {
  listeners.add(tell);
  return () => listeners.delete(tell);
}

/** Runs [run] until the rules have answered all it asks, then hands [then] what came of it; at once when they have already. */
export function afterRules(run, then, rounds = MOST_ROUNDS) {
  const before = missing;
  const mine = (missing = new Set());
  let made;
  try {
    made = run();
  } finally {
    missing = before;
  }
  if (!mine.size || rounds <= 1) return then(made);
  return Promise.all(mine).then(() => afterRules(run, then, rounds - 1));
}

/** What [run] makes of the rules' answers. */
export const withRules = async (run) => afterRules(run, (made) => made);

/**
 * [streams] with the best first, then the same file from other add-ons, then what the rules would hide. Null without rules.
 * [sort] is another order for this list: SOURCE_ORDER, RESOLUTION_THEN_SIZE or QUICKEST.
 */
export function rankStreams(streams, title, sort = null) {
  if (!ask || !streams.length) return null;
  const key = JSON.stringify([title, sort]);
  // A screen asks again for the same list, also in the order it was given here.
  if (last.title === key && last.from.size === streams.length && streams.every((stream) => last.from.has(stream))) {
    return last.ordered.slice();
  }
  const answer = rules(streams, title, sort ? { purpose: "LIST", sort } : { purpose: "LIST" });
  // Until it is there the list stays as it was put in order before.
  if (!answer) return last.title === key ? streams.slice() : null;
  const places = new Set();
  const tell = (one) => said.set(streams[one.at], { tier: one.tier, reasons: [...(one.reasons || [])], alsoOn: one.also?.length || 0 });
  answer.shown.forEach((one) => one.also.forEach((at) => said.set(streams[at], { tier: "OTHER", reasons: [], alsoOn: 0 })));
  answer.shown.forEach(tell);
  answer.hidden.forEach(tell);
  answer.shown.forEach((one) => places.add(one.at));
  answer.shown.forEach((one) => one.also.forEach((at) => places.add(at)));
  answer.hidden.forEach((one) => places.add(one.at));
  streams.forEach((_, at) => places.add(at));
  last = { from: new Set(streams), title: key, ordered: [...places].map((at) => streams[at]), great: answer.great === true };
  return last.ordered.slice();
}

/** What the rules said about a source of the last list: { tier, reasons, alsoOn }. Null when they were not asked. */
export const wordAbout = (stream) => (stream && ask && said.get(stream)) || null;

/** How long Play still listens for other add-ons once it has a great source. The Fire TV waits as long. */
export const GREAT_GRACE_MS = 500;

/** True when the first source of the list that was last put in order is a great one, so asking for the pick is worth it. */
export const lastListStartsGreat = () => Boolean(ask && last.great);

/**
 * The source to play by itself: undefined without rules, null when none of [streams] should. With [greatOnly] only one so
 * good that the add-ons still searching could hardly bring a better one.
 */
export function pickStream(streams, title, question, { greatOnly = false } = {}) {
  const answer = rules(streams, title, question);
  if (!answer) return undefined;
  if (greatOnly && !answer.great) return null;
  return answer.pick == null ? null : streams[answer.pick];
}
