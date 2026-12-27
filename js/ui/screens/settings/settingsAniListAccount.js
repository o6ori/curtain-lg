/** Who is signed in to AniList, or how to; the long code itself is pasted on the phone page (AniListAccount.kt). */
import { AniListService } from "../../../data/repository/aniListService.js";
import { Router } from "../../navigation/routerState.js";
import { t } from "./settingsScreenContext.js";

export function openAniListAccount() {
  const { signedIn, name, ended } = AniListService.account();
  const returnFocusKey = "tracking:anilist";
  if (!signedIn) {
    this.openOptionDialog({
      title: t("anilist_name"),
      message: t(ended ? "anilist_sign_in_ended" : "anilist_how_to_connect"),
      options: [
        { id: "phone", label: t("setup_phone_title") },
        { id: "close", label: t("action_close", {}, "Close") }
      ],
      returnFocusKey,
      onSelect: ({ id }) => {
        if (id === "phone") void Router.navigate("phoneSetup");
      }
    });
    return;
  }
  this.openOptionDialog({
    title: t("anilist_name"),
    message: `${t("anilist_connected_as", [name])}\n${t("anilist_connected_description")}\n${t("anilist_disconnect_subtitle")}`,
    options: [
      { id: "close", label: t("action_close", {}, "Close") },
      { id: "out", label: t("trakt_disconnect", {}, "Disconnect") }
    ],
    returnFocusKey,
    onSelect: async ({ id }) => {
      if (id !== "out") return;
      await AniListService.signOut();
      if (this.isMounted) await this.render();
    }
  });
}
