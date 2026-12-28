/** What a phone that is a remote can do on the TV: press keys, play and pause, and search. */
import { REMOTE_KEYS } from "../../core/phone/remoteCommands.js";
import { openTitle } from "../screens/curtain/openPages.js";
import { Router } from "./routerState.js";

const MOST_TITLES = 30;
/** The TV must not leave these for a search. */
const STAYS = ["player", "profileSelection", "signIn", "firstRun", "experienceModeSelection", "essentialAddonSetup"];

/** A key as the TV's own remote gives it. */
function send(type, keyCode) {
  const event = new KeyboardEvent(type, { bubbles: true, cancelable: true });
  // Chromium leaves keyCode at 0 for events that a page makes.
  for (const name of ["keyCode", "which"]) Object.defineProperty(event, name, { get: () => keyCode });
  return (document.activeElement || document.body).dispatchEvent(event);
}

function press(key) {
  const keyCode = REMOTE_KEYS[key];
  const on = document.activeElement;
  const untouched = send("keydown", keyCode);
  // The browser itself presses a button only for a real key.
  if (untouched && key === "OK" && on?.tagName === "BUTTON" && on.isConnected) on.click();
  setTimeout(() => send("keyup", keyCode), 30);
  return true;
}

const maySearch = () => Boolean(Router.getCurrent()) && !STAYS.includes(Router.getCurrent());
const screenOf = (route) => (Router.getCurrent() === route ? Router.getCurrentScreen() : null);
const player = () => screenOf("player");
const found = () => screenOf("search")?.titles?.() || [];

export const RemoteTarget = {
  press,
  playPause() {
    const screen = player();
    screen?.togglePause?.();
    return Boolean(screen);
  },
  seekBy(seconds) {
    const screen = player();
    if (!screen) return false;
    const length = Number(screen.getPlaybackDurationSeconds()) || Infinity;
    screen.seekPlaybackSeconds(Math.min(length, Math.max(0, Number(screen.getPlaybackCurrentSeconds() || 0) + seconds)));
    return true;
  },
  search(words) {
    if (!maySearch()) return false;
    const page = screenOf("search");
    if (page?.searchFor) page.searchFor(words);
    else void Router.navigate("search", { query: words });
    return true;
  },
  open(title) {
    if (!maySearch()) return false;
    const item = found().find((one) => one.id === title.id && one.type === title.type);
    if (item) void openTitle({ ...item, catalogType: item.type });
    return Boolean(item);
  },
  titles: () => found().slice(0, MOST_TITLES).map(({ id, type, name, title, releaseInfo, year }) => ({ id, type, name: name || title || "", year: String(releaseInfo || year || "").slice(0, 4) }))
};
