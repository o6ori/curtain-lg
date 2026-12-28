/** "Add to mix" in the menu of a show (ScoutAddToMix.kt): one of the viewer's mixes, or a new one named after the show. */
import { SharedCore } from "../../core/shared/sharedCore.js";
import { I18n } from "../../i18n/index.js";
import { NuvioDialog } from "./nuvioDialog.js";

export const addToMix = {
  action: "addToMix",
  get label() {
    return I18n.t("scout_mixes_add", {});
  },
  async run({ id, title, poster, background }) {
    const core = await SharedCore.ready();
    const show = { id, title, poster, background };
    const { title: heading, fresh, mixes } = await core.mixesFor(show);
    const choose = (mix) => () => {
      dialog.destroy();
      void core.toggleInMix(mix, show);
    };
    const dialog = new NuvioDialog({
      title: heading,
      widthVw: 37.5,
      buttons: [...mixes.map((mix) => ({ label: `${mix.label} • ${mix.line}`, key: mix.key, onAction: choose(mix.key) })), { label: fresh, key: "fresh", onAction: choose(null) }],
      onDismiss: () => dialog.destroy()
    });
    dialog.mount(document.body);
  }
};
