import { DebridSettingsStore } from "../../data/local/debridSettingsStore.js";
import { SharedCore } from "../shared/sharedCore.js";
import { DEBRID_PROVIDER_IDS } from "./debridProviders.js";

/** Signs in once and keeps only the cookie, never the password. Gives SAVED, REFUSED or UNREACHABLE. */
export async function signInToLinkSnappy(name, password) {
  if (!name || !password) return "REFUSED";
  let cookie;
  try {
    cookie = await (await SharedCore.ready()).linkSnappySignIn(name, password);
  } catch (_) {
    return "UNREACHABLE";
  }
  if (!cookie) return "REFUSED";
  DebridSettingsStore.setProviderApiKey(DEBRID_PROVIDER_IDS.LINKSNAPPY, cookie);
  DebridSettingsStore.set({ enabled: true });
  return "SAVED";
}
