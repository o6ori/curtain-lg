/**
 * Pages that wait beside the screen, whole and drawn (.parked in base.css). Bringing one in only moves it, where a page
 * that was hidden or taken out has to be laid out and drawn again.
 *
 * Standing there isn't free: each layer of such a page takes memory and a share of every frame. So only the pages the next
 * press can lead to are awake; the others sleep (.asleep), built but not laid out.
 */
import { whenCalm } from "../../runtime/whenCalm.js";

/** A film gets their memory, but not before it had time to start. */
const FILM_AFTER_MS = 4000;
const POINTED_AFTER_MS = 120;
const ROW_PAGES = ["home", "movies", "shows"];
const MENU_PAGES = [...ROW_PAGES, "search", "settings", "myList", "forYou", "sports"];
let here = null;
let cameFrom = null;
let pointed = null;
let pointTimer = null;
let sweeping = false;
let filmTimer = null;
let playing = false;

function filmPlays(plays) {
  if (plays === playing) return;
  playing = plays;
  clearTimeout(filmTimer);
  const mark = () => document.body.classList.toggle("playing-film", playing);
  if (plays) filmTimer = setTimeout(mark, FILM_AFTER_MS);
  else whenCalm(mark);
}

const wanted = (page) =>
  page === pointed || (page === "detail" && ROW_PAGES.includes(here)) || (page === cameFrom && !MENU_PAGES.includes(here));

function sweep() {
  if (sweeping) return;
  sweeping = true;
  whenCalm(() => {
    sweeping = false;
    document.querySelectorAll(".screen.parked").forEach((page) => page.classList.toggle("asleep", !wanted(page.id)));
  });
}

export function nowOn(route) {
  if (MENU_PAGES.includes(route)) cameFrom = route;
  here = route;
  pointAt(null);
  filmPlays(route === "player");
}

/** The menu's focus rests on a page: it wakes up before OK is pressed. */
export function pointAt(route) {
  clearTimeout(pointTimer);
  pointTimer = setTimeout(() => {
    pointed = route;
    if (route) document.getElementById(route)?.classList.remove("asleep");
    sweep();
  }, POINTED_AFTER_MS);
}

/** Once what stands there now has been drawn. */
export const drawn = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));

export function park(container) {
  if (!container) return;
  container.style.display = "block";
  container.classList.add("stays", "parked");
  container.classList.remove("asleep");
  sweep();
}

export function unpark(container) {
  container?.classList.remove("parked", "asleep");
}
