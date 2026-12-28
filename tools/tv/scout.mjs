// The pages next to For you: Mixes, a mix of one's own that plays, a country, Your taste, One title, More filters, who watches, and Ask.
import { options as made } from "./curtain.mjs";
import { openSettings } from "./settings.mjs";

const invented = () => {
  localStorage.setItem(
    "profiles",
    JSON.stringify([
      { id: "1", name: "Ann" },
      { id: "2", name: "Bo" }
    ])
  );
  const real = window.fetch.bind(window);
  window.asked = [];
  window.fetch = (input, options = {}) => {
    const url = String(input.url || input);
    if (/\/fx\/manifest\.json$/.test(url))
      return real(input, options)
        .then((answer) => answer.text())
        .then(
          (body) =>
            new Response(body.replace(/"tt9"/g, '"tt"'), {
              headers: { "content-type": "application/json" }
            })
        );
    const show = url.match(/\/meta\/series\/(tt\d+)\.json/);
    if (show && !show[1].startsWith("tt9"))
      return Promise.resolve(
        new Response(
          JSON.stringify({
            meta: {
              id: show[1],
              type: "series",
              name: `Show ${show[1]}`,
              videos: window.episodesOf(show[1])
            }
          }),
          { headers: { "content-type": "application/json" } }
        )
      );
    if (/\/stream\/series\/tt[0-8]/.test(url))
      return Promise.resolve(
        new Response(
          JSON.stringify({
            streams: window.noSources
              ? []
              : [
                  {
                    name: "Test",
                    title: "Test.Show.1080p.WEB-DL.mkv",
                    url: `${window.__TV_TEST_BASE__}/fx/film.mp4`
                  }
                ]
          }),
          { headers: { "content-type": "application/json" } }
        )
      );
    if (!url.startsWith("https://openrouter.ai/")) return real(input, options);
    window.asked.push([url, options.body]);
    const say = (body, status = 200) =>
      Promise.resolve(
        new Response(JSON.stringify(body), {
          status,
          headers: { "content-type": "application/json" }
        })
      );
    if (!JSON.stringify(options.headers).includes("goodkey")) return say({}, 401);
    if (!options.body) return say({ data: { limit_remaining: null } });
    const titles = [1, 2, 3].map((n) => ({
      title: `Film ${n}`,
      year: 2010 + n,
      type: "movie",
      reason: `It fits ${n}`
    }));
    return say({
      choices: [
        {
          finish_reason: "stop",
          message: { content: JSON.stringify({ rowName: "Heists", titles }) }
        }
      ],
      usage: { prompt_tokens: 100, completion_tokens: 50 }
    });
  };
};
/** The test's own add-on knows no show of the TMDB stand-in; this gives each the episodes it has for one of its own. */
const episodes = (id) =>
  [1, 2].flatMap((season) =>
    [1, 2, 3, 4].map((episode) => ({
      id: `${id}:${season}:${episode}`,
      season,
      episode,
      title: `Part ${episode}`,
      released: `201${season}-0${episode}-01T00:00:00.000Z`,
      overview: "What happens."
    }))
  );
export const options = {
  ...made,
  init: `${made.init};window.episodesOf=${episodes};(${invented})();`
};

export default async (tv) => {
  // PART=taste,one,mixes,ask walks only those.
  const part = (name) => !process.env.PART || process.env.PART.split(",").includes(name);
  const text = (where) =>
    tv.js(
      `((document.querySelector(${JSON.stringify(where)})||{}).innerText||'').replace(/\\s+/g,' ')`
    );
  /** Which page is there. */
  const here = () =>
    tv.js(
      "[...document.querySelectorAll('.screen')].filter(n=>n.offsetWidth&&n.children.length).map(n=>n.id).join(' ')"
    );
  const count = (where) => tv.js(`document.querySelectorAll(${JSON.stringify(where)}).length`);
  const must = (name, right, now = "") => {
    console.log(right ? "ok " : "BAD", name, "|", String(now).slice(0, 260));
    if (!right) throw new Error(name);
  };
  const page = async () =>
    `${await text(".sc-title")} | ${await text(".sc-hero")} | on: ${await text(".sc-focus")}`;
  /** Goes to the word across the top, or the mood, with this name, and presses it. */
  const openFrom = async (row, name) => {
    await tv.until(
      "document.querySelectorAll('.fy-tile').length > 3 && !document.querySelector('.fy-page.loading')",
      20000
    );
    const at = await tv.js(
      `[...document.querySelectorAll('.fy-${row}')].findIndex(n=>n.textContent===${JSON.stringify(name)})`
    );
    if (at < 0) throw new Error(`no ${name}: ${await text(".fy-words")}`);
    await tv.key("up", 4);
    if (await tv.js("!!document.querySelector('.cp-menu-item.focused')")) await tv.key("down");
    if (row === "tab") await tv.key("down", 2);
    const now = () =>
      tv.js(
        `[...document.querySelectorAll('.fy-${row}')].findIndex(n=>n.classList.contains('fy-focus'))`
      );
    for (let i = 0; i < 40 && (await now()) !== at; i += 1)
      await tv.key((await now()) < at ? "right" : "left", 1, 60);
    await tv.key("ok");
  };
  const type = async (words) => {
    await tv.until("document.activeElement.tagName==='INPUT'", 3000);
    await tv.js(`(()=>{document.activeElement.value=${JSON.stringify(words)}})()`);
    await tv.key("ok");
  };

  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000);
  await tv.wait(500);
  await tv.key("back");
  await tv.key("right", 3);
  await tv.key("ok");
  await tv.until("document.querySelectorAll('.fy-tile').length > 3", 20000);
  await tv.wait(1200);
  await tv.shot("s01-you");

  if (part("taste")) {
    await openFrom("word", "Your taste");
    await tv.until(
      "document.querySelectorAll('.sc-bars').length > 1 && !document.querySelector('.sc-page.loading')",
      20000
    );
    await tv.wait(1200);
    await tv.shot("s02-taste");
    must("your taste has bars and titles", (await count(".sc-posters .sc-item")) > 2, await page());
    await tv.key("up", 5);
    await tv.key("ok", 1, 500);
    must("a genre asks what to do", (await count(".fy-length")) === 2, await text(".fy-lengths"));
    await tv.shot("s03-genre");
    await tv.key("ok");
    await tv.until("(document.getElementById('catalogSeeAll')||{}).offsetWidth > 0", 5000);
    await tv.wait(1500);
    await tv.shot("s04-slice");
    must(
      "the genre opens with titles",
      (await tv.js("document.body.innerText")).match(/Film|Show/),
      await here()
    );
    await tv.key("back", 1, 1200);
    must("back on the taste page", (await count(".sc-page")) === 1, await page());
    await tv.key("back", 1, 800);
  }
  if (part("one")) {
    await openFrom("tab", "One at a time");
    await tv.until(
      "document.querySelector('.sc-hero .fy-name, .sc-hero .fy-logo') && document.querySelectorAll('.sc-chips .sc-item').length === 5",
      20000
    );
    await tv.wait(700);
    await tv.shot("s05-one");
    const first = await page();
    await tv.key("right");
    await tv.key("ok", 1, 1200);
    must("one title after another", (await page()) !== first, await page());
    await tv.key("back", 1, 800);

    await openFrom("tab", "More filters");
    await tv.until("document.querySelectorAll('.sc-grid .sc-item').length > 3", 8000);
    await tv.wait(1500);
    await tv.shot("s06-filters");
    await tv.key("down", 3, 250);
    await tv.key("right", 1, 250);
    await tv.wait(400);
    await tv.shot("s07-filters-down");
    must("the remote goes through the tiles", await text(".sc-focus"), await page());
    await tv.key("back", 1, 800);
  }
  if (part("mixes")) {
    await openFrom("word", "Mixes");
    await tv.until(
      "document.querySelectorAll('.sc-wide .sc-item').length > 2 && document.querySelector('.sc-chips .sc-item')",
      20000
    );
    await tv.wait(2500);
    await tv.shot("s08-ready");
    must("ready mixes", (await count(".sc-wide .sc-item")) > 2, await page());
    await tv.key("up");
    await tv.key("right", 6, 100);
    await tv.key("ok", 1, 800);
    await tv.until("document.querySelectorAll('.sc-strip .sc-item').length > 3", 20000);
    await tv.wait(700);
    await tv.shot("s09-own");
    must("a mix of one's own", (await count(".sc-tabs")) === 5, await page());
    await tv.key("down", 5, 200);
    await tv.key("ok");
    await tv.until(
      "/Coming up/.test(document.body.innerText) && !document.querySelector('.sc-page.loading')",
      20000
    );
    await tv.wait(900);
    await tv.shot("s10-mix");
    must("the mix has something to play", /Play/.test(await text(".sc-chips")), await page());
    must("the remote waits on Play", (await text(".sc-focus")).trim() === "Play", await page());
    const plays =
      "document.querySelector('video') && document.querySelector('video').currentTime > 0.5";
    const atMix =
      "(document.getElementById('scout')||{}).offsetWidth > 0 && document.querySelector('.sc-hero').innerText";
    const playing = await text(".sc-hero");
    await tv.key("ok");
    await tv.until(plays, 25000);
    must("an episode plays", true, await here());
    await tv.wait(500);
    await tv.shot("s11-playing");
    for (let i = 0; i < 4 && !/scout/.test(await here()); i += 1) await tv.key("back", 1, 900);
    must(
      "back at the mix",
      /scout/.test(await here()),
      `${playing} / ${await page()} ${await text(".sc-note")}`
    );
    await tv.wait(500);
    await tv.shot("s11-left");
    await tv.key("ok");
    await tv.until(plays, 25000);
    await tv.js(
      "(()=>{const v=document.querySelector('video');v.currentTime=v.duration-0.4;v.play()})()"
    );
    await tv.until(atMix, 15000);
    await tv.wait(700);
    await tv.shot("s11-next");
    const next = await page();
    console.log("after the end:", next, await text(".sc-note"), "|", await text(".sc-chips"));
    await tv.until(plays, 25000);
    must("the next one plays by itself", true, await here());
    for (let i = 0; i < 4 && !/scout/.test(await here()); i += 1) await tv.key("back", 1, 900);
    must("back at the mix again", (await count(".sc-page")) === 1, await page());
    await tv.key("back", 1, 800);
    must("back at all mixes", /Mixes/.test(await text(".sc-title")), await page());
    await tv.key("back", 1, 800);
  }
  if (part("ask")) {
    await openFrom("word", "Just me");
    await tv.wait(300);
    await tv.shot("s12-who");
    await tv.key("down");
    await tv.key("ok", 1, 900);
    must(
      "someone joins",
      /Bo/.test(await tv.js("[...document.querySelectorAll('.fy-word')].pop().textContent")),
      await text(".fy-lengths")
    );
    await tv.key("back", 1, 400);

    await tv.key("up", 4);
    if (await tv.js("!!document.querySelector('.cp-menu-item.focused')")) await tv.key("down");
    await tv.key("down");
    await tv.key("ok", 1, 1200);
    await tv.shot("s13-ai");
    must("asking begins with a service", /OpenRouter/.test(await text(".sc-cards")), await page());
    await tv.key("down");
    await tv.key("ok", 1, 400);
    await tv.shot("s14-key");
    await type("sk-or-v1-goodkey0123456789012345678901234567890");
    await tv.until("document.querySelector('.sc-field')", 8000);
    await tv.wait(500);
    await tv.shot("s15-ask");
    await tv.key("ok", 1, 400);
    await type("a heist film");
    await tv.until("document.querySelector('.fy-lengths-reading')", 8000);
    await tv.shot("s16-consent");
    must(
      "nothing went out yet",
      (await tv.js("window.asked.filter(([,body])=>body).length")) === 0,
      await text(".fy-lengths")
    );
    for (
      let i = 0;
      i < 12 &&
      !(await tv.js("document.querySelectorAll('.fy-length')[1].classList.contains('fy-focus')"));
      i += 1
    )
      await tv.key("down", 1, 80);
    await tv.key("ok");
    await tv
      .until("document.querySelectorAll('.sc-wide .sc-item').length > 0", 15000)
      .catch(async () => console.log(await page(), await text(".sc-note")));
    await tv.wait(900);
    await tv.shot("s17-answer");
    must("the answer", /Heists/.test(await text(".sc-title")), await page());
    await tv.key("back", 1, 700);
    must("back to the question", (await count(".sc-field")) === 1, await page());
    await tv.key("back", 1, 900);
    must("and to For you", (await count(".fy-tile")) > 3, await text(".fy-question"));
  }
  if (part("settings")) {
    await openSettings(tv, "forYou");
    await tv.until("document.querySelector('[data-focus-key=\"forYou:ask\"]')", 8000);
    const row = (key) => text(`[data-focus-key="${key}"]`);
    must(
      "mixes, the country and asking are there",
      /Mixes/.test(await row("forYou:mixesRow")) && /Not set up/.test(await row("forYou:ask")),
      await row("forYou:countryShelf")
    );
    await tv.js("document.querySelector('[data-focus-key=\"forYou:countryShelf\"]').click()");
    await tv.wait(700);
    await tv.shot("s20-settings");
    await tv.js("document.querySelector('[data-focus-key=\"forYou:ask\"]').click()");
    await tv.until("document.querySelectorAll('.sc-cards .sc-item').length === 5", 8000);
    must("a key is added from the settings", true, await page());
    await tv.key("back", 1, 900);
    must(
      "back in the settings",
      /AI key/.test(await row("forYou:ask")),
      await tv.js("(document.querySelector('.focused')||{}).innerText")
    );
    await tv.key("back", 3, 900);
    await openSettings(tv, "playback");
    await tv.wait(500);
    await tv
      .js(
        'document.querySelector(\'[data-focus-key="playback:section:interface"],[data-focus-key*="nterface"]\').click()'
      )
      .catch(() => {});
    console.log(
      await tv.js(
        "[...document.querySelectorAll('[data-focus-key]')].map(n=>n.dataset.focusKey).join(' ')"
      )
    );
  }
};
