/** The rows of a streaming service's page: what is popular, new and well rated there, shows and films apart. */

const ROWS = [
  { key: "popular_shows", kind: "TV", title: "Popular shows" },
  { key: "popular_movies", kind: "MOVIE", title: "Popular movies" },
  { key: "new_shows", kind: "TV", title: "New shows", sortBy: "first_air_date.desc", votes: 20, out: true },
  { key: "new_movies", kind: "MOVIE", title: "New movies", sortBy: "primary_release_date.desc", votes: 20, out: true },
  { key: "top_shows", kind: "TV", title: "Top rated shows", sortBy: "vote_average.desc", votes: 300 },
  { key: "top_movies", kind: "MOVIE", title: "Top rated movies", sortBy: "vote_average.desc", votes: 300 }
];

/** [folder] is the service's card, which has one source for its shows and one for its films. [today] is like 2026-12-27. */
export function serviceRows(folder, today, words) {
  return ROWS.flatMap(({ key, kind, title, sortBy, votes, out }) => {
    const own = (folder.sources || []).find((source) => source.mediaType === kind);
    if (!own) return [];
    const filters = { ...own.filters, ...(votes ? { voteCountGte: votes } : null), ...(out ? { releaseDateLte: today } : null) };
    return [{ key, title: words(`service_row_${key}`, title), type: kind === "TV" ? "series" : "movie", source: { ...own, ...(sortBy ? { sortBy } : null), filters } }];
  });
}
