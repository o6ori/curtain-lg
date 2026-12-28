/** A small stand-in for TMDB and two add-ons: always the same films and shows, made up from their numbers. */
const GENRES = { movie: [28, 35, 18, 27, 878, 10749, 53, 16], tv: [18, 35, 10765, 80, 9648, 16] };
const LANG = ["en", "en", "en", "ko", "es"];

export function title(kind, id) {
  const g = GENRES[kind];
  const base = {
    id, overview: `About ${id}`, poster_path: `/p${id}.jpg`, backdrop_path: `/b${id}.jpg`, vote_average: 6 + (id % 35) / 10,
    vote_count: 900 + ((id * 37) % 9000), popularity: 100 - (id % 90), genre_ids: [g[id % g.length], g[(id * 3 + 1) % g.length]],
    original_language: LANG[id % LANG.length], adult: false
  };
  return kind === "movie"
    ? { ...base, title: `Film ${id}`, original_title: `Film ${id}`, release_date: `${2010 + (id % 16)}-05-10` }
    : { ...base, name: `Show ${id}`, original_name: `Show ${id}`, first_air_date: `${2010 + (id % 16)}-05-10`, origin_country: ["US"] };
}

const list = (kind, start, page) => ({ page, total_pages: 5, total_results: 100, results: Array.from({ length: 20 }, (_, i) => title(kind, start + (page - 1) * 20 + i)) });
const hash = (text) => [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 5000, 7);

const people = (id) => ({
  cast: Array.from({ length: 12 }, (_, i) => ({ id: id * 100 + i, name: `Player ${i + 1}`, character: `Part ${i + 1}`, profile_path: `/p${id + i}.jpg`, order: i })),
  crew: [{ id: id * 100 + 50, name: "Director One", job: "Director", department: "Directing" }]
});

export function tmdb(url) {
  const at = new URL(url);
  const path = at.pathname.replace(/^\/3/, "");
  const page = Number(at.searchParams.get("page") || 1);
  let m;
  if ((m = path.match(/^\/discover\/(movie|tv)$/))) {
    const asked = [...at.searchParams].filter(([k]) => k !== "page" && k !== "api_key").map(([k, v]) => k + v).join();
    return list(m[1], 1000 + hash(asked), page);
  }
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/recommendations$/))) return list(m[1], Number(m[2]) * 10, page);
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/similar$/))) return list(m[1], Number(m[2]) * 10 + 40, page);
  // "Film 7" is found as such.
  if ((m = path.match(/^\/search\/(movie|tv)$/)) && /^(Film|Show) \d+$/.test(at.searchParams.get("query")))
    return { page: 1, results: [title(m[1], Number(at.searchParams.get("query").slice(5)))], total_pages: 1, total_results: 1 };
  if ((m = path.match(/^\/search\/(movie|tv)$/))) return list(m[1], 1000 + hash(at.searchParams.get("query") || ""), page);
  if ((m = path.match(/^\/find\/tt(\d+)$/))) {
    const id = Number(m[1]);
    return id < 1000 ? (id % 2 ? { movie_results: [title("movie", id)], tv_results: [] } : { movie_results: [], tv_results: [title("tv", id)] }) : { movie_results: [title("movie", id)], tv_results: [title("tv", id)] };
  }
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/external_ids$/))) return { id: Number(m[2]), imdb_id: `tt${m[2]}` };
  if ((m = path.match(/^\/(movie|tv)\/(\d+)$/))) {
    const t = title(m[1], Number(m[2]));
    return { ...t, genres: t.genre_ids.map((id) => ({ id, name: `Genre ${id}` })), runtime: 100, number_of_seasons: 2, seasons: [{ id: 1, season_number: 1 }, { id: 2, season_number: 2 }], episode_run_time: [45], status: "Ended",
      keywords: { keywords: [{ id: 9715, name: "superhero" }], results: [{ id: 9715, name: "superhero" }] }, credits: people(t.id), aggregate_credits: { cast: people(t.id).cast.map((p) => ({ ...p, roles: [{ character: p.character, episode_count: 8 }] })), crew: [] }, external_ids: { imdb_id: `tt${t.id}` }, imdb_id: `tt${t.id}`,
      overview: `About ${t.id}. A long enough description that takes more than one line on the page, so it shows how the words break and where they end when there is more to read.`,
      production_companies: [{ id: 1, name: "Company One", logo_path: "/p1.png" }], networks: [{ id: 2, name: "Network Two", logo_path: "/p2.png" }] };
  }
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/credits$/))) return people(Number(m[2]));
  if ((m = path.match(/^\/(movie|tv)\/(\d+)\/videos$/))) return { results: [{ id: "v", key: "trailer0001", site: "YouTube", type: "Trailer", official: true, name: "Official Trailer", iso_639_1: "en" }] };
  if ((m = path.match(/^\/tv\/(\d+)\/season\/(\d+)$/))) {
    const [, show, season] = m.map(Number);
    return { id: show * 10 + season, season_number: season, name: `Season ${season}`, episodes: Array.from({ length: 8 }, (_, i) => ({
      id: show * 1000 + season * 100 + i, episode_number: i + 1, season_number: season, name: `Episode ${i + 1} of ${show}`, overview: `What happens in part ${i + 1}.`, air_date: `201${season}-03-${String(i + 1).padStart(2, "0")}`, runtime: 45, vote_average: 7 + i / 10, still_path: `/b${show + i}.jpg` })) };
  }
  if ((m = path.match(/^\/watch\/providers\/(movie|tv)$/))) return { results: [8, 9, 337, 15, 350].map((id) => ({ provider_id: id, provider_name: `Service ${id}`, logo_path: "/l.png", display_priority: id })) };
  return null;
}
