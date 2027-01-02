/** The viewer's list, wherever it is kept: with Curtain, or with the service chosen in Settings. */
import { ProfileGuard } from "../../../core/profile/profileGuard.js";
import { LocalStore } from "../../../core/storage/localStore.js";
import { simklStatusKey } from "../../../core/tracking/libraryEntryFilters.js";
import { itemOf } from "./titleItems.js";

const repository = () => import("../../../data/repository/libraryRepository.js").then((part) => part.libraryRepository);

const newestFirst = (one, other) => (Number(other.listedAt) || 0) - (Number(one.listedAt) || 0);

export const MyList = {
  /** [tell] is told when a title was added or taken away, here or at the service. */
  watch(tell) {
    const stops = ["savedLibraryItems", "libraryBadgeIndex"].map((key) => LocalStore.watch(key, tell));
    return () => stops.forEach((stop) => stop());
  },

  /** Calls [show] with the titles, the one added last in front, and again when more is known about them. */
  async read(show, wanted = () => true) {
    const library = await repository();
    const fit = async (entries) => {
      const items = entries
        .filter((entry) => simklStatusKey(entry) !== "dropped")
        .sort(newestFirst)
        .map((entry) => itemOf({ ...entry, name: entry.name || entry.title }));
      const fitting = await ProfileGuard.fitting(items, false);
      if (wanted()) show(fitting);
    };
    const entries = await library.getItems({ hydrate: false });
    await fit(entries);
    if (wanted() && entries.some((entry) => !entry.poster || !entry.name)) await library.hydrateItems(entries, { shouldContinue: wanted, onBatch: fit });
  }
};
