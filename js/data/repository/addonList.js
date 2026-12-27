/** The profile's addons in their order, and what can be changed about one. */
import { addonRepository } from "./addonRepository.js";

export async function addonList(options = {}) {
  const urls = addonRepository.getInstalledAddonUrls();
  const addons = await addonRepository.getInstalledAddons({ ...options, includeDisabled: true });
  return urls.map((url) => {
    const addon = addons.find((one) => addonRepository.normalizeUrl(one.baseUrl) === addonRepository.normalizeUrl(url));
    return { url, name: addon?.displayName || addon?.name || "", on: addonRepository.isAddonEnabled(url), addon };
  });
}

/** [change] is remove, up, on or off. False when it could not be done. */
export async function changeAddon(url, change) {
  const urls = addonRepository.getInstalledAddonUrls();
  const at = urls.indexOf(url);
  if (at < 0 || !addonRepository.canEdit()) return false;
  if (change === "remove") return addonRepository.removeAddon(url);
  if (change === "up") {
    if (at > 0) urls.splice(at - 1, 0, ...urls.splice(at, 1));
    return addonRepository.setAddonOrder(urls);
  }
  if (change !== "on" && change !== "off") return false;
  const changed = addonRepository.setAddonEnabledStates([{ url, enabled: change === "on" }], { replace: false });
  if (changed) addonRepository.notifyAddonsChanged("enabled");
  return changed;
}
