import { FirstRun } from "../setup/firstRun.js";

/** Curtain has one way of working; the first start is its own page. */
export function resolveExperienceRoute() {
  return FirstRun.isDue() ? "firstRun" : "home";
}
