/** Whether Sports is in the menu: only once there is a link or a key for games. Remembered, so that the menu does not jump. */
import { SharedCore } from "../../../core/shared/sharedCore.js";
import { LocalStore } from "../../../core/storage/localStore.js";

const KEY = "curtainSportsInMenu";

export const SportsMenu = {
  shown: () => LocalStore.get(KEY, false) === true,

  watch: (tell) => LocalStore.watch(KEY, tell),

  /** Follows the links and the key from now on. */
  async start() {
    if (this.started) return;
    this.started = true;
    try {
      const core = await SharedCore.ready();
      await core.loadSports();
      core.sportsInMenu((shown) => {
        if (shown !== SportsMenu.shown()) LocalStore.set(KEY, shown);
      });
    } catch (_) {
      this.started = false;
    }
  }
};
