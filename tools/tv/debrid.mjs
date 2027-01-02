// A torrent played through a made-up AllDebrid, or Deepbrid (env SERVICE=deepbrid), with the key put in as the settings page keeps it.
import { options as walk } from "./walk.mjs";
const invented = () => {
  if (!localStorage.getItem("debridSettings")) localStorage.setItem("debridSettings", JSON.stringify({ enabled: true, [window.testService === "deepbrid" ? "deepbridApiKey" : "allDebridApiKey"]: "testkey" }));
  const real = window.fetch.bind(window);
  const say = (body) => Promise.resolve(new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } }));
  const fine = (data) => say({ status: "success", data });
  window.asked = [];
  window.fetch = (input, options = {}) => {
    const url = String(input.url || input);
    const at = new URL(url, location.href);
    if (at.host === "api.alldebrid.com") {
      window.asked.push(at.pathname + (JSON.stringify(options.headers || {}).includes("Bearer testkey") ? "" : " WITHOUT KEY"));
      if (at.pathname === "/v4.1/magnet/status") return fine({ magnets: [] });
      if (at.pathname === "/v4/magnet/upload") return fine({ magnets: [{ id: 42, hash: "a".repeat(40), ready: true }] });
      if (at.pathname === "/v4/magnet/files") return fine({ magnets: [{ id: 42, files: [{ n: "Low.Tide.2020.1080p.mkv", s: 5e9, l: "https://alldebrid.example/f/1" }] }] });
      if (at.pathname === "/v4/link/unlock") return fine({ link: `${window.__TV_TEST_BASE__}/fx/film.mp4?from-alldebrid`, filename: "Low.Tide.2020.1080p.mkv", filesize: 5e9 });
      return fine({ message: "gone" });
    }
    if (at.host === "www.deepbrid.com") {
      window.asked.push(at.pathname + (JSON.stringify(options.headers || {}).includes("Bearer testkey") ? "" : " WITHOUT KEY"));
      if (at.pathname.endsWith("/torrents/add")) return say({ error: 0, id: 7 });
      if (at.pathname.endsWith("/torrents/info")) return say(at.search ? { id: 7, filename: "Low.Tide.2020.1080p.mkv", status: "downloaded", links: [`${window.__TV_TEST_BASE__}/fx/film.mp4?from-deepbrid`] } : []);
      return say({ error: 0 });
    }
    if (at.pathname.includes("/fx/stream/"))
      return say({ streams: [{ name: "Torrent", title: "Low.Tide.2020.1080p.WEB-DL.H.264.mkv", infoHash: "a".repeat(40), fileIdx: 0 }] });
    return real(input, options);
  };
};
export const options = { init: `${walk.init};localStorage.setItem("curtainFirstRun",'"over"');window.testService=${JSON.stringify(process.env.SERVICE || "alldebrid")};(${invented})();` };
export default async (tv) => {
  await tv.open();
  await tv.until("document.querySelectorAll('.cp-card.drawn').length > 5", 20000).catch(() => {});
  await tv.wait(1500);
  await tv.rows();
  await tv.key("down", 1);
  await tv.wait(700);
  await tv.key("ok");
  await tv.wait(3000);
  await tv.key("ok");
  await tv.wait(7000);
  await tv.shot("d1-playing");
  console.log("asked the service:", await tv.js("JSON.stringify(window.asked)"));
  const film = await tv.js("(document.querySelector('video')||{}).currentSrc||'nothing'");
  console.log("playing:", film);
  if (!film.includes(process.env.SERVICE === "deepbrid" ? "from-deepbrid" : "from-alldebrid")) throw new Error("the torrent did not play");
};
