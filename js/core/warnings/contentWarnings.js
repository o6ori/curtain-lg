/** What viewers warn about on doesthedogdie.com, asked by the shared code (ContentWarnings.kt) with somebody's own key. */
import { SharedCore } from "../shared/sharedCore.js";
import { LocalStore } from "../storage/localStore.js";

/** The key itself is with the shared code; pages only have to know that there is one. */
const HAS_KEY = "contentWarningsKey";

export const ContentWarnings = {
  hasKey: () => LocalStore.get(HAS_KEY, false) === true,
  /** A word of SetupAnswer. An empty key takes it away. */
  async saveKey(typed) {
    const answer = await (await SharedCore.ready()).saveWarningsKey(String(typed || ""));
    if (answer === "SAVED") LocalStore.set(HAS_KEY, Boolean(String(typed || "").trim()));
    return answer;
  },
  /** { problem } or { warnings: [{ topic, yes, no }] }; asked for only when somebody opens them, because they give a story away. */
  of: async (imdbId) => (await SharedCore.ready()).contentWarnings(imdbId)
};
