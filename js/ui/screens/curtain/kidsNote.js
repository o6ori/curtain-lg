/** Why a kids profile sees nothing: without a TMDB key no rating can be looked up (kidsNeedKey in KidsLocked.kt). */
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { I18n } from "../../../i18n/index.js";

let needed = false;
let following = null;
const told = new Set();

export const KidsNote = {
  /** [title, text], or null when there is nothing to say. */
  text: () => (needed && ProfileGuard.isKids() ? [I18n.t("kids_no_key_title"), I18n.t("kids_no_key_body")] : null),

  watch(tell) {
    told.add(tell);
    following ||= SharedCore.ready()
      .then((core) =>
        core.kidsNeedKey((now) => {
          needed = now;
          told.forEach((one) => one());
        })
      )
      .catch(() => (following = null));
    return () => told.delete(tell);
  }
};
