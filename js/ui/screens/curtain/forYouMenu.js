/** Whether For you is in the menu, for each profile. Remembered here too, so that the menu does not jump. */
import { ProfileManager } from "../../../core/profile/profileManager.js";
import { LocalStore } from "../../../core/storage/localStore.js";

const KEY = "curtainForYouHidden";
const hidden = () => LocalStore.get(KEY, null) || {};
const profile = () => String(ProfileManager.getActiveProfileId() || "1");

export const ForYouMenu = {
  shown: () => hidden()[profile()] !== true,
  watch: (tell) => LocalStore.watch(KEY, tell),
  set(shown) {
    if (shown !== ForYouMenu.shown()) LocalStore.set(KEY, { ...hidden(), [profile()]: !shown });
  }
};
