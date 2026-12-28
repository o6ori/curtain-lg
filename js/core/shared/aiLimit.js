/** What AI with the viewer's own key may cost on this profile each day (AiCostStore in the shared code), for the settings. */
import { SharedCore } from "./sharedCore.js";

let known = null;

export const AiLimit = {
  /** { limits, limit, spent } in cents as last read, or null. */
  now: () => known,
  /** Reads it again; true where it is other than what was known. */
  async read() {
    const { limits, limit, spent } = await (await SharedCore.ready()).aiNow();
    const before = JSON.stringify(known);
    known = { limits, limit: limit ?? null, spent };
    return JSON.stringify(known) !== before;
  },
  async set(cents) {
    await (await SharedCore.ready()).setAiLimit(cents);
    await this.read();
  },
  money: (cents) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(cents / 100)
};
