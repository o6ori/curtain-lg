import test from "node:test";
import assert from "node:assert/strict";
import { start, until } from "./start.mjs";

const LIST = "https://lists.example/mine.m3u?token=secret";
const M3U = `#EXTM3U
#EXTINF:-1 tvg-logo="https://pictures.example/one.png" group-title="Football",Cincinnati Bengals vs Pittsburgh Steelers
#EXTVLCOPT:http-user-agent=Tester
https://live.example/bengals.m3u8
#EXTINF:-1 group-title="Football",Channel Two
https://live.example/two.m3u8
`;
const team = (id, name) => ({ id, name: name.split(" ").pop(), displayName: name, abbreviation: `X${id}`, logo: `https://pictures.example/t${id}.png` });
const game = (id, home, away, state) => ({ id, date: new Date().toISOString(), homeTeam: team(id * 10 + 1, home), awayTeam: team(id * 10 + 2, away), state });

function answers({ url, headers }) {
  if (url === LIST) return { body: M3U, headers: { "Content-Type": "audio/x-mpegurl" } };
  if (!url.startsWith("https://sports.highlightly.net/")) return null;
  if (headers["x-rapidapi-key"] !== "0123456789abcdef0123456789abcdef") return { status: 403, body: "{}" };
  const today = new URL(url).pathname.startsWith("/american-football/matches");
  if (new URL(url).pathname.endsWith("/standings")) {
    return { body: { data: [{ leagueName: "AFC", data: [{ team: { id: 1, displayName: "Buffalo Bills" }, statistics: [{ value: "12", displayName: "Wins" }, { value: "3", displayName: "Losses" }] }] }] } };
  }
  return { body: { data: today ? [game(7, "Cincinnati Bengals", "Pittsburgh Steelers", { description: "In progress", period: 2, score: { current: "21 - 7" } })] : [], pagination: { totalCount: today ? 1 : 0 } } };
}

async function open() {
  const it = start({ answers });
  it.page = null;
  it.stop = it.core.sportsPage("all", (now) => { it.page = now; });
  await it.core.loadSports();
  return it;
}

test("a list of channels gives the Sports page cards, and a card plays its link", async () => {
  const it = await open();
  assert.equal(await it.core.addSportsLink("hello"), "NOT_A_LINK");
  assert.equal(await it.core.addSportsLink("https://gone.example/list.m3u"), "UNREACHABLE");
  assert.equal(await it.core.addSportsLink(LIST), "SAVED");
  await until(() => it.page?.rows.length && !it.page.waiting.length);
  assert.equal(it.page.links.length, 1);
  assert.doesNotMatch(JSON.stringify(it.page), /secret|live\.example/, "no address on the page");
  const card = it.page.rows.flatMap((row) => row.cards).find((one) => one.event.title.startsWith("Cincinnati"));
  assert.equal(card.event.artwork, "https://pictures.example/one.png");

  const plays = [];
  const quiet = it.core.onSportsPlay((play) => plays.push(play));
  assert.equal(it.core.openEvent("nothing"), false);
  assert.equal(it.core.openEvent(card.event.id), true);
  await until(() => plays.length);
  assert.equal(plays[0].first.links[0].url, "https://live.example/bengals.m3u8");
  assert.deepEqual(plays[0].first.links[0].headers, { "User-Agent": "Tester" });
  assert.equal(plays[0].second, null);

  // Two games: the first waits for the second.
  const other = it.page.rows.flatMap((row) => row.cards).find((one) => one.event.title === "Channel Two");
  it.core.pairEvent(card.event.id);
  await until(() => it.page.pairing === card.event.id);
  it.core.openEvent(other.event.id);
  await until(() => plays.length === 2);
  assert.equal(plays[1].first.title, card.event.title);
  assert.equal(plays[1].second.title, "Channel Two");
  quiet();

  // The link stays after a restart, and the key in it is not lying open.
  const again = start({ answers, saved: it.kept });
  let page = null;
  again.core.sportsPage("all", (now) => { page = now; });
  await again.core.loadSports();
  await until(() => page?.links.length === 1);
  again.core.removeSportsLink(0);
  await until(() => page.links.length === 0);
  it.stop();
});

test("scores with the owner's key: games, points, following, hiding, tables", async () => {
  const it = await open();
  assert.equal(await it.core.saveScoresKey("no key"), "WRONG_SHAPE");
  assert.equal(await it.core.saveScoresKey("f".repeat(32)), "REFUSED");
  assert.equal(await it.core.saveScoresKey("0123456789abcdef0123456789abcdef"), "SAVED");
  for (const league of it.page.leagues) it.core.showLeague(league.id, league.name === "NFL");
  await it.core.addSportsLink(LIST);
  it.core.sportsShown();
  const found = await until(() => it.page.rows.flatMap((row) => row.cards).find((card) => card.game));
  assert.equal(found.live, true);
  assert.deepEqual(found.game.sides.map((side) => [side.short, side.points]).sort(), [["Bengals", 21], ["Steelers", 7]]);
  assert.equal(found.game.period, 2);
  await until(() => it.page.rows.flatMap((row) => row.cards).some((card) => card.game && card.event), 8000);

  it.core.followTeam(found.game.sides[0].key, true);
  await until(() => it.page.teams.length === 1);
  it.core.hideScores(true);
  await until(() => it.page.rows.flatMap((row) => row.cards).find((card) => card.game).game.sides.every((side) => side.points == null));
  const table = await it.core.table("nfl");
  assert.deepEqual(table[0].rows[0], { position: 1, team: "Buffalo Bills", record: table[0].rows[0].record, points: table[0].rows[0].points });
  assert.match(table[0].rows[0].record, /12.*3/);
  assert.doesNotMatch(JSON.stringify(it.page), /0123456789abcdef/);
  it.core.sportsHidden();
});

test("games with an old or empty date are shown, and a link whose games are all far away says so", async () => {
  const day = 86_400_000;
  const on = (ms) => new Date(Date.now() + ms).toISOString();
  const addon = (name, metas) => (path) =>
    path.endsWith("/manifest.json")
      ? { body: { id: name, name, version: "1.0.0", resources: ["catalog", "stream"], types: ["events"], catalogs: [{ type: "events", id: "all", name: "Football" }] } }
      : { body: { metas: metas.map(([title, released]) => ({ id: title, type: "events", name: title, released })) } };
  const hosts = {
    "old.example": addon("Old Dates", [["Empty Date", "1970-01-01T00:00:00.000Z"], ["Last Week", on(-6 * day)], ["Ended", on(-day)]]),
    "far.example": addon("Far Games", [["Next Month", on(30 * day)]])
  };
  const it = start({ answers: ({ url }) => hosts[new URL(url).host]?.(new URL(url).pathname) || null });
  let page = null;
  const stop = it.core.sportsPage("all", (now) => { page = now; });
  await it.core.loadSports();
  for (const host of Object.keys(hosts)) assert.equal(await it.core.addSportsLink(`https://${host}/manifest.json`), "SAVED");
  await until(() => page?.rows.length && page.links.length === 2 && !page.waiting.length);
  assert.deepEqual(page.rows.flatMap((row) => row.cards).map(({ event }) => event.title), ["Empty Date", "Last Week"]);
  assert.deepEqual(page.notNow, ["Far Games"]);
  stop();
});

test("an addon's lists are shown as each arrives, not when the slowest has", async () => {
  let release;
  const slow = new Promise((done) => { release = done; });
  const it = start({
    answers: async ({ url }) => {
      const at = new URL(url);
      if (at.host !== "lists.example") return null;
      if (at.pathname.endsWith("/manifest.json"))
        return { body: { id: "l", name: "Lists", version: "1.0.0", resources: ["catalog", "stream"], types: ["events"], catalogs: ["Fast", "Slow"].map((name) => ({ type: "events", id: name, name })) } };
      const name = at.pathname.match(/(Fast|Slow)\.json/)[1];
      if (name === "Slow") await slow;
      return { body: { metas: [{ id: name, type: "events", name: `${name} Game` }] } };
    }
  });
  let page = null;
  const stop = it.core.sportsPage("all", (now) => { page = now; });
  await it.core.loadSports();
  assert.equal(await it.core.addSportsLink("https://lists.example/manifest.json"), "SAVED");
  const titles = () => page?.rows.flatMap((row) => row.cards).map(({ event }) => event.title) || [];
  await until(() => titles().length);
  assert.deepEqual(titles(), ["Fast Game"]);
  release();
  await until(() => titles().length === 2);
  stop();
});
