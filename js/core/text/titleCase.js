/** Titles of rows with capitals on every main word, as the Fire TV app writes them (TitleCase.kt): change both. */

const SMALL = new Set("a an the and but or nor of for in on at to by with from as".split(" "));
/** After one of these a title starts anew. */
const STARTS_ANEW = /[:·•–—|!?]$|^[-&/+]$/;
const LETTER = /[a-zà-öø-ÿ]/i;

const raise = (word) =>
  word
    .split("-")
    .map((part, at, parts) => (part === part.toLowerCase() && !(at && at < parts.length - 1 && SMALL.has(part)) ? part.replace(LETTER, (letter) => letter.toUpperCase()) : part))
    .join("-");

/** Words with a capital of their own, such as TV, HBO or iPhone, stay as they are, and so do other languages. */
export function titleCase(text, locale = "en") {
  const title = String(text == null ? "" : text);
  if (!/^en\b/i.test(locale)) return title;
  const words = title.split(/(\s+)/);
  const last = words.length - 1 - [...words].reverse().findIndex((word) => LETTER.test(word));
  let first = true;
  return words
    .map((word, at) => {
      if (!word.trim()) return word;
      const small = !first && at !== last && SMALL.has(word.toLowerCase());
      first = STARTS_ANEW.test(word);
      return small ? word : raise(word);
    })
    .join("");
}
