// A small pretend addon with invented titles, drawn posters and a free test film, so the app can be tried offline.
import fs from "node:fs";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
export const names = [
  "Harbor Lights",
  "Nine Winters",
  "The Long Field",
  "Paper Moonrise",
  "Static",
  "Low Tide",
  "Glass Orchard",
  "Midnight Ferry",
  "Copper Sky",
  "The Quiet Mile",
  "Redwood",
  "Second Sun",
  "Tin Soldiers",
  "Blue Hour",
  "Northbound",
  "Salt Road",
  "Hollow Bay",
  "The Understudy",
  "Kite Season",
  "Last Train Home"
];
const kinds = { movie: ["Popular", "New", "Drama", "Comedy"], series: ["Popular", "New", "Crime"] };
const hue = (n) => (n * 47) % 360;
export const svg = (w, h, n, t) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue(n)},55%,42%)"/><stop offset="1" stop-color="hsl(${hue(n + 3)},60%,14%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w * 0.7}" cy="${h * 0.32}" r="${h * 0.16}" fill="hsla(${hue(n + 5)},70%,70%,.55)"/><text x="50%" y="86%" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${Math.round(w / 12)}" fill="#fff">${t}</text></svg>`;
const film = process.env.TV_FILM || "/tmp/film.mp4";
export function fixture(url, req, res) {
  const m = url.pathname.match(/^\/fx\/(.*)$/);
  if (!m) return false;
  const base = `http://${req.headers.host}/fx`;
  const p = decodeURIComponent(m[1]);
  const json = (o) => {
    res.writeHead(200, { ...cors, "content-type": "application/json" });
    res.end(JSON.stringify(o));
    return true;
  };
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    res.end();
    return true;
  }
  const preview = (type, n) => ({
    id: `tt9${type === "movie" ? 1 : 2}${String(n).padStart(5, "0")}`,
    type,
    name: names[n % names.length],
    poster: `${base}/img/poster/${n}.svg`,
    background: `${base}/img/wide/${n}.svg`,
    description:
      "An invented title for trying the app. Nothing here is a real film, and the text is only as long as a real one would be.",
    releaseInfo: String(2015 + (n % 11)),
    imdbRating: (6 + (n % 30) / 10).toFixed(1),
    genres: ["Drama", "Mystery"],
    runtime: `${90 + n} min`
  });
  if (p === "second/manifest.json")
    return json({ id: "test.second", version: "2.1.0", name: "Second list", description: "Nothing in it", types: ["movie"], resources: ["catalog"], catalogs: [] });
  if (p === "manifest.json")
    return json({
      id: "test.fixture",
      version: "1.0.0",
      name: "Test titles",
      description: "Invented titles",
      types: ["movie", "series"],
      idPrefixes: ["tt9"],
      resources: ["catalog", "meta", "stream"],
      catalogs: Object.entries(kinds).flatMap(([type, l]) =>
        l.map((name, i) => ({
          type,
          id: `${type}-${i}`,
          name,
          extra: [{ name: "skip" }, ...(i === 0 ? [{ name: "search" }] : [])]
        }))
      )
    });
  let q;
  // An addon with sources only, that takes its time: after<ms>/<what it has>/manifest.json
  if ((q = p.match(/^after(\d+)\/([^/]+)\/(manifest\.json|stream\/.*)$/))) {
    const [, ms, about, what] = q;
    if (what === "manifest.json")
      return json({ id: `test.after${ms}`, version: "1.0.0", name: `After ${ms}`, description: about, types: ["movie", "series"], idPrefixes: ["tt9"], resources: ["stream"], catalogs: [] });
    const filename = `Test.Film.2020.${about.replace(/ /g, ".")}-FLUX.mkv`;
    setTimeout(() => json({ streams: [{ name: `After ${ms}`, title: filename, url: `${base}/film.mp4?after${ms}`, behaviorHints: { videoSize: 16e9, filename } }] }), Number(ms));
    return true;
  }
  if ((q = p.match(/^catalog\/(\w+)\/\w+-(\d+)(?:\/(.*))?\.json$/))) {
    const skip = Number((q[3] || "").match(/skip=(\d+)/)?.[1] || 0);
    const s = (q[3] || "").match(/search=([^&]+)/)?.[1]?.toLowerCase();
    const all = names.map((_, i) => preview(q[1], (i + Number(q[2]) * 5) % 20));
    return json({
      metas: skip ? [] : s ? all.filter((x) => x.name.toLowerCase().includes(s)) : all
    });
  }
  if ((q = p.match(/^meta\/(\w+)\/tt9\d(\d+)\.json$/))) {
    const x = { ...preview(q[1], Number(q[2])), cast: ["Anna Berg", "Tom Hill", "Mira Stone", "Jan Vos", "Lea Frost"], director: ["Ian Park"] };
    if (q[1] === "series")
      x.videos = [1, 2].flatMap((s) =>
        [1, 2, 3, 4, 5, 6].map((e) => ({
          id: `${x.id}:${s}:${e}`,
          season: s,
          episode: e,
          title: `Part ${e}`,
          released: `202${s}-0${e}-01T00:00:00.000Z`,
          overview: "What happens in this part.",
          thumbnail: `${base}/img/wide/${s * 7 + e}.svg`
        }))
      );
    return json({ meta: x });
  }
  if (p.startsWith("stream/"))
    return json({
      // Out of order on purpose: the app's source rules have to put the best one first.
      streams: [
        ["480p DVDRip XviD", 700],
        ["720p CAM", 900],
        ["1080p WEB-DL DDP5.1 H.264", 4000],
        ["720p WEB-DL AAC H.264", 2000]
      ].map(([about, mb]) => ({
        name: "Test film",
        title: `Test.Film.2020.${about.replace(/ /g, ".")}-FREE.mkv`,
        url: `${base}/film.mp4?${encodeURIComponent(about)}`,
        subtitles: ["eng", "spa"].map((lang) => ({ id: `${lang}-1`, lang, url: `${base}/${lang}.srt` })),
        behaviorHints: { videoSize: mb * 1e6, filename: `Test.Film.2020.${about.replace(/ /g, ".")}-FREE.mkv` }
      }))
    });
  if ((q = p.match(/^img\/(\w+)\/(\d+)\.svg$/))) {
    const w = q[1] === "poster";
    // perf.mjs wants pictures that cost as much to unpack as real ones.
    const real = process.env.PICS && `${process.env.PICS}/${w ? "p" : "b"}${q[2] % 24}.jpg`;
    if (real && fs.existsSync(real)) {
      res.writeHead(200, { ...cors, "content-type": "image/jpeg", "cache-control": "max-age=999" });
      res.end(fs.readFileSync(real));
      return true;
    }
    res.writeHead(200, {
      ...cors,
      "content-type": "image/svg+xml",
      "cache-control": "max-age=999"
    });
    res.end(svg(w ? 500 : 1280, w ? 750 : 720, Number(q[2]), names[q[2] % 20]));
    return true;
  }
  if (/^\w{3}\.srt$/.test(p)) {
    res.writeHead(200, { ...cors, "content-type": "application/x-subrip" });
    res.end(Array.from({ length: 180 }, (_, i) => {
      const at = (s) => `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")},000`;
      return `${i + 1}\n${at(i * 5)} --> ${at(i * 5 + 4)}\nLine ${i + 1} (${p.slice(0, 3)})\n`;
    }).join("\n"));
    return true;
  }
  if (p === "channels.m3u") {
    const channel = (name, group, picture, address = "film.mp4") => `#EXTINF:-1 ${picture ? `tvg-logo="${base}/img/${picture}" ` : ""}group-title="${group}",${name}\n${base}/${address}?${encodeURIComponent(name)}`;
    const many = Array.from({ length: 300 }, (_, at) => channel(`Channel ${at + 1}`, "Channels", at % 3 ? "" : `wide/${at}.svg`));
    res.writeHead(200, { ...cors, "content-type": "audio/x-mpegurl" });
    res.end(["#EXTM3U", channel("Copper Hawks vs Salt Kings", "Football", "wide/4.svg"), channel("Broken", "Football", "", "gone.mp4"), channel("Mended", "Football", "", "gone.mp4"), channel("Mended", "Football", "", "film.mp4"), ...many].join("\n"));
    return true;
  }
  if (p === "film.mp4" && fs.existsSync(film)) {
    const size = fs.statSync(film).size;
    const r = (req.headers.range || "").match(/bytes=(\d+)-(\d*)/);
    const a = r ? +r[1] : 0,
      b = r && r[2] ? +r[2] : size - 1;
    if (a >= size) {
      res.writeHead(416, { ...cors, "content-range": `bytes */${size}` });
      res.end();
      return true;
    }
    res.writeHead(r ? 206 : 200, {
      ...cors,
      "content-type": "video/webm",
      "accept-ranges": "bytes",
      "content-length": b - a + 1,
      ...(r ? { "content-range": `bytes ${a}-${b}/${size}` } : {})
    });
    fs.createReadStream(film, { start: a, end: b }).pipe(res);
    return true;
  }
  res.writeHead(404, cors);
  res.end();
  return true;
}
