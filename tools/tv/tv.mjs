// Runs the built app (dist/) in a Chromium of the age LG TVs have, with a webOS user agent, a fixture addon and
// the remote's keys. Usage: node tools/tv/tv.mjs <68|87|108|new> <outDir> <script.mjs>
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { fixture } from "./fixture.mjs";

const root = path.resolve(import.meta.dirname, "../..");
/** How long the internet takes to answer, in ms; at home it is a few hundred. */
const NET = Number(process.env.NET || 0);
const away = () => new Promise((resolve) => setTimeout(resolve, NET));
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".xml": "application/xml",
  ".wasm": "application/wasm",
  ".mp4": "video/mp4"
};
const YEAR = {
  68: [2020, "05.20.10", "5.0"],
  87: [2022, "03.20.10", "22"],
  108: [2024, "13.20.10", "24"],
  new: [2026, "33.20.10", "26"]
};
export const KEY = {
  up: 38,
  down: 40,
  left: 37,
  right: 39,
  ok: 13,
  back: 461,
  play: 415,
  pause: 19
};

// The first press only ends the spotlights at the start; walks that press at once go without them (option `opening`).
const WITHOUT_OPENING = `Object.defineProperty(window,"CurtainOpening",{get(){},set(){}});`;
// Every start opens on the profiles; the walks of everything else start at Home (option `profiles`).
const WITHOUT_PROFILES = `for(const key of ["openWithLastProfile","hasEverSelectedProfile"])if(localStorage.getItem(key)===null)localStorage.setItem(key,"true");`;

const eyes = `(()=>{const away=n=>n.closest(".parked");
  Object.defineProperty(HTMLElement.prototype,"__width",{get(){return away(this)?0:this.offsetWidth}});
  Object.defineProperty(HTMLElement.prototype,"__parent",{get(){return away(this)?null:this.offsetParent}});
  window.__all=s=>[...document.querySelectorAll(s)].filter(n=>!away(n));window.__one=s=>__all(s)[0]||null})();`;

export async function openTv(engine, outDir, { dist = process.env.DIST || path.join(root, "dist"), init = "", outside = null, account = false, opening = false, profiles = false } = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const requests = [];
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (NET && url.pathname.startsWith("/fx/")) await away();
    if (fixture(url, req, res)) return;
    const file = path.join(
      dist,
      url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname)
    );
    if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "content-type": mime[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const bin = engine === "new" ? "google-chrome" : `/tmp/chr/${engine}/chrome-linux/chrome`;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tv-"));
  const [, , sys] = YEAR[engine];
  const chromeMajor = engine === "new" ? 132 : engine;
  const ua = `Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeMajor}.0.0.0 Safari/537.36 WebAppManager webOS.TV-${sys}`;
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/proxy/i.test(k)) delete env[k];
  const chrome = spawn(
    bin,
    [
      engine === "new" ? "--headless=new" : "--headless",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--window-size=1920,1080",
      "--hide-scrollbars",
      "--autoplay-policy=no-user-gesture-required",
      "--mute-audio",
      "--disable-background-networking",
      `--user-agent=${ua}`,
      "about:blank"
    ],
    { env, stdio: ["ignore", "ignore", "pipe"] }
  );
  const port = await new Promise((resolve, reject) => {
    let text = "";
    const t = setTimeout(() => reject(new Error("no devtools: " + text.slice(-400))), 15000);
    chrome.stderr.on("data", (d) => {
      text += d;
      const m = text.match(/ws:\/\/127\.0\.0\.1:(\d+)/);
      if (m) {
        clearTimeout(t);
        resolve(m[1]);
      }
    });
  });
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(
      (x) => x.type === "page"
    );
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const logs = [];
  const heard = [];
  let answerOutside = null;
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      return m.error ? p[1](new Error(JSON.stringify(m.error))) : p[0](m.result);
    }
    heard.forEach((hear) => hear(m));
    if (m.method === "Fetch.requestPaused") void answerOutside(m.params);
    if (m.method === "Network.requestIntercepted") void answerOutside(m.params);
    if (m.method === "Runtime.exceptionThrown")
      logs.push(
        "EXC " +
          (
            m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text
          ).slice(0, 600)
      );
    if (m.method === "Runtime.consoleAPICalled" && /error|warning/.test(m.params.type))
      logs.push(
        m.params.type +
          " " +
          m.params.args
            .map((a) => a.value ?? a.description ?? "")
            .join(" ")
            .slice(0, 400)
      );
    if (
      m.method === "Network.requestWillBeSent" &&
      !m.params.request.url.startsWith(base) &&
      !/^(data|blob):/.test(m.params.request.url)
    )
      requests.push(m.params.request.url);
  };
  const send = (method, params = {}) =>
    new Promise((a, b) => {
      pending.set(++id, [a, b]);
      ws.send(JSON.stringify({ id, method, params }));
    });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  // [outside] answers for hosts on the internet: (url) => { type, body } or null.
  if (outside) {
    const patterns = ["*://api.themoviedb.org/*", "*://image.tmdb.org/*", "*://www.youtube.com/*", "*://sports.highlightly.net/*", "*://logos.example/*", "*://api.trakt.tv/*", "*://api.simkl.com/*", "*://graphql.anilist.co/*"].map((urlPattern) => ({ urlPattern }));
    answerOutside = async ({ requestId, interceptionId, request }) => {
      if (NET) await away();
      const answer = await outside(request.url);
      const headers = [{ name: "access-control-allow-origin", value: "*" }, { name: "access-control-allow-headers", value: "*" }];
      if (answer) headers.push({ name: "content-type", value: answer.type });
      const responseCode = answer ? answer.status || 200 : 404;
      const body = Buffer.from(answer?.body || "");
      if (interceptionId) {
        const head = `HTTP/1.1 ${responseCode} OK\r\n${headers.map(({ name, value }) => `${name}: ${value}\r\n`).join("")}content-length: ${body.length}\r\n\r\n`;
        const rawResponse = Buffer.concat([Buffer.from(head), body]).toString("base64");
        return send("Network.continueInterceptedRequest", { interceptionId, rawResponse }).catch(() => {});
      }
      return send("Fetch.fulfillRequest", { requestId, responseCode, responseHeaders: headers, body: body.toString("base64") }).catch(() => {});
    };
    // Chromium 68 has only the older way to answer for a host.
    await send("Fetch.enable", { patterns }).catch(() => send("Network.setRequestInterception", { patterns }));
  }
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `${eyes}window.PalmSystem={deviceInfo:JSON.stringify({modelName:"TEST",platformVersion:"${sys}",screenWidth:1920,screenHeight:1080}),launchParams:"{}",stageReady(){},activate(){}};window.__TV_TEST_BASE__="${base}";window.__CURTAIN_TEST_WITHOUT_ACCOUNT__=${!account};${opening ? "" : WITHOUT_OPENING}${profiles ? "" : WITHOUT_PROFILES}${init}`
  });
  const tv = {
    base,
    logs,
    requests,
    send,
    /** Everything the browser tells by itself, for traces. */
    onEvent: (hear) => heard.push(hear),
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    open: (p = "/") => send("Page.navigate", { url: base + p }),
    /** Pages that wait beside the screen (.parked) are not there for a walk: it sees what an eye would. */
    async js(code) {
      code = code
        .replace(/\boffsetWidth\b/g, "__width")
        .replace(/\boffsetParent\b/g, "__parent")
        .replace(/document\.querySelectorAll\(/g, "__all(")
        .replace(/document\.querySelector\(/g, "__one(");
      const r = await send("Runtime.evaluate", {
        expression: code,
        awaitPromise: true,
        returnByValue: true
      });
      if (r.exceptionDetails)
        throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async until(code, ms = 15000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await tv.js(code).catch(() => false)) return true;
        await tv.wait(80);
      }
      throw new Error("never: " + code);
    },
    async key(name, times = 1, gap = 350) {
      for (let i = 0; i < times; i++) {
        const code = KEY[name];
        const k =
          {
            up: "ArrowUp",
            down: "ArrowDown",
            left: "ArrowLeft",
            right: "ArrowRight",
            ok: "Enter",
            back: "GoBack"
          }[name] || name;
        for (const type of ["rawKeyDown", "keyUp"])
          await send("Input.dispatchKeyEvent", {
            type,
            windowsVirtualKeyCode: code,
            nativeVirtualKeyCode: code,
            key: k,
            code: k
          });
        await tv.wait(gap);
      }
    },
    /** What the TV's keyboard does: the text arrives in one piece. */
    type: (text) => tv.js(`document.execCommand("insertText", false, ${JSON.stringify(text)})`),
    /** Keeps [name] down for [ms]; the TV repeats a held key about 20 times a second. */
    /** From the spotlight at the top of a page to its first row. */
    async rows() {
      if (!(await tv.js("[...document.querySelectorAll('.screen:not(.parked) .cp-page.in-rows .cp-stage.spot .cp-spot')].some((n)=>n.offsetWidth)"))) return;
      await tv.key("down");
      await tv.wait(400);
    },
    async hold(name, ms) {
      const code = KEY[name];
      const send1 = (type, autoRepeat = false) =>
        send("Input.dispatchKeyEvent", { type, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, key: name, code: name, autoRepeat });
      const end = Date.now() + ms;
      await send1("rawKeyDown");
      await tv.wait(400);
      while (Date.now() < end) {
        await send1("rawKeyDown", true);
        await tv.wait(50);
      }
      await send1("keyUp");
    },
    async shot(name) {
      const r = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(outDir, name + ".png"), Buffer.from(r.data, "base64"));
    },
    async close() {
      ws.close();
      chrome.kill("SIGKILL");
      server.close();
      server.closeAllConnections?.();
      await new Promise((r) => setTimeout(r, 300));
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  };
  return tv;
}

// Not awaited up here: a walk that opens a second TV imports this file while it runs.
if (process.argv[1] === import.meta.filename) void walk();

async function walk() {
  const [, , engine, out, script] = process.argv;
  const { default: run, options } = await import(path.resolve(script));
  const tv = await openTv(engine, out, options);
  try {
    await run(tv);
    console.log("OK", engine);
  } catch (e) {
    console.log("FAIL", engine, e.message);
    await tv.shot("fail").catch(() => {});
    process.exitCode = 1;
  }
  if (tv.logs.length) console.log([...new Set(tv.logs)].slice(0, 12).join("\n"));
  const hosts = {};
  for (const u of tv.requests) {
    const h = new URL(u).host;
    hosts[h] = (hosts[h] || 0) + 1;
  }
  console.log("asked outside:", JSON.stringify(hosts));
  await tv.close();
}
