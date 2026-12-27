/** What the profile page asks besides the usual: a profile's age limit, when its PIN is wanted, and the main profile's PIN. */
import { I18n } from "../../i18n/index.js";
import { NuvioDialog } from "../../ui/components/nuvioDialog.js";
import { askPin } from "../../ui/components/pinDialog.js";
import { ProfileGuard } from "./profileGuard.js";

const t = (key, values = []) => I18n.t(key, values);
const LIMIT_WORDS = { y: "preschool", g: "young", pg: "pg", m: "teen", kids: "kids" };
const ASK_WORDS = { EVERY_TIME: "every", NOT_AT_START: "not_start", LIMITS_ONLY: "limits" };
const askWord = (ask) => t(`profile_pin_ask_${ASK_WORDS[ask]}`);

const limitWord = (choice) => (choice ? `${t(`rating_limit_${LIMIT_WORDS[choice.code]}`)} · ${choice.label}` : t("rating_limit_none"));

/** [page] is the profile page: { main(), say(text), closed(dialog), opened(dialog), forgot(id) }. */
export function createProfileLimitDialogs(page) {
  const mainPin = (heading, support, onOpen) =>
    askPin({ profileId: "1", heading, support, onOpen, onLeave: () => page.closed(), onForgot: () => page.forgot("1") });

  const choose = (title, subtitle, choices, className) => {
    const dialog = new NuvioDialog({
      title,
      subtitle,
      panelClassName: className,
      initialFocusIndex: Math.max(0, choices.findIndex(({ selected }) => selected)),
      buttons: choices.map(({ label, selected, act }, at) => ({
        label,
        selected,
        key: String(at),
        onAction: () => {
          dialog.destroy();
          page.closed();
          act();
        }
      })),
      onDismiss: () => page.closed()
    });
    page.opened(dialog.mount(document.body));
  };

  return {
    async limitButton(profile) {
      const { now, choices } = await ProfileGuard.limit(profile.id);
      return `${t("rating_limit_tab")}: ${now ? t(`rating_limit_${LIMIT_WORDS[now]}`) : limitWord(choices.find(({ code }) => code === now))}`;
    },

    async askButton(profile) {
      return t("profile_pin_ask_label", [askWord((await ProfileGuard.pinAsk(profile.id)).now)]);
    },

    /** The limit of [profile]; with a PIN on the main profile only that one changes it. */
    async limit(profile) {
      const { now, choices } = await ProfileGuard.limit(profile.id);
      const main = page.main();
      const save = async (choice) => {
        await ProfileGuard.setLimit(profile.id, choice?.code || null);
        page.say(t("rating_limit_saved", [profile.name, choice ? choice.label : t("rating_limit_none")]));
      };
      const pick = (choice) => {
        if ((choice?.code || null) === (now || null)) return;
        if (!ProfileGuard.hasPin("1")) {
          if (choice) page.say(t("rating_limit_needs_pin", [main.name]));
          else void save(null);
          return;
        }
        mainPin(
          t("rating_limit_change_heading", [main.name]),
          t("rating_limit_change_support", [profile.name, choice ? choice.label : t("rating_limit_none")]),
          () => void save(choice).then(() => page.closed())
        );
      };
      const kids = choices.find(({ code }) => code === "kids");
      const others = choices.filter((choice) => choice !== kids);
      choose(
        t("rating_limit_hint", [main.name]),
        `${t("rating_limit_kids")}: ${t("rating_limit_kids_sub")}\n${t("rating_limit_note", [main.name])}`,
        [null, kids, ...others].map((choice) => ({ label: limitWord(choice), selected: (choice?.code || null) === (now || null), act: () => pick(choice) })),
        "profile-choices"
      );
    },

    /** When the PIN of [profile] is asked, once it has been typed. */
    ask(profile) {
      askPin({
        profileId: String(profile.id),
        heading: t("profile_pin_ask_verify", [profile.name]),
        support: t("profile_pin_overlay_unlock_support"),
        onLeave: () => page.closed(),
        onForgot: () => page.forgot(String(profile.id)),
        onOpen: async () => {
          const { now, choices } = await ProfileGuard.pinAsk(profile.id);
          const words = { EVERY_TIME: [], NOT_AT_START: [profile.name], LIMITS_ONLY: [profile.name] };
          choose(
            t("profile_pin_ask_heading", [profile.name]),
            choices.map((ask) => `${askWord(ask)}: ${t(`profile_pin_ask_${ASK_WORDS[ask]}_sub`, words[ask])}`).join("\n"),
            choices.map((ask) => ({
              label: askWord(ask),
              selected: ask === now,
              act: async () => {
                await ProfileGuard.setPinAsk(profile.id, ask);
                page.say(t("profile_pin_ask_saved", [profile.name, askWord(ask)]));
              }
            })),
            "profile-choices"
          );
        }
      });
    },

    /** [act], behind the main profile's PIN where a limit could be got around otherwise. */
    async beforeAdding(act) {
      if (!(await ProfileGuard.mainPinToAdd())) return act();
      return mainPin(t("rating_limit_add_heading", [page.main().name]), t("rating_limit_add_support"), act);
    },
    /** False when the main profile has no say in it. */
    async beforeRemoving(profile, act) {
      if (!(await ProfileGuard.mainPinToRemove(profile.id))) return false;
      mainPin(t("rating_limit_delete_heading", [page.main().name]), t("rating_limit_delete_support"), act);
      return true;
    }
  };
}
