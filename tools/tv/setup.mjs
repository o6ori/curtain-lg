// The first start of a new TV: the welcome page, the code, a phone that types keys and an addon, then Home.
import { createRequire } from "node:module";
import { options as curtain } from "./curtain.mjs";

const { createPluginHttpServer } = createRequire(import.meta.url)("../../services/plugin-http.cjs");
const PORT = 2721;
const health = { returnValue: true, protocolVersion: 1, serviceVersion: 1, runtimeVersion: "test", quickjsVersion: "test", workerSupport: true, maxConcurrency: 1, memoryTier: "bounded", jsPluginCapability: true, networkBoundary: true, port: PORT };
export const options = {
  // The TV's own bus answers for the helper; the helper itself is the real one.
  init: `window.PalmServiceBridge=function(){this.call=(url)=>setTimeout(()=>this.onservicecallback(JSON.stringify(/plugin\\.service\\/ping/.test(url)?${JSON.stringify(health)}:{returnValue:false,errorText:"test"})),5);this.cancel=()=>{}};`,
  outside(url) {
    if (url.includes("/3/configuration")) return { type: "application/json", body: "{}" };
    return curtain.outside(url);
  }
};

export default async (tv) => {
  const helper = createPluginHttpServer({ port: PORT });
  if (!helper.listening) await new Promise((resolve) => helper.listen(PORT, "127.0.0.1", resolve));
  try {
    await tv.open();
    await tv.until("document.querySelector('.su-row.on')", 20000);
    await tv.wait(800);
    await tv.shot("s1-first");
    await tv.key("ok");
    await tv.until("document.querySelector('.su-code')", 15000);
    await tv.wait(500);
    await tv.shot("s2-code");
    const page = await tv.js("document.querySelector('.su-address').textContent");
    const html = await (await fetch(page)).text();
    console.log("the phone's page:", html.length, "characters,", (html.match(/<h2>[^<]+/g) || []).map((part) => part.slice(4)).join(" / "));
    const ask = async (path, body) => {
      const answer = await fetch(new URL(`api/${path}`, page), body ? { method: "POST", body: JSON.stringify(body) } : undefined);
      return answer.json();
    };
    console.log("state:", JSON.stringify(await ask("state")));
    console.log("wrong key:", JSON.stringify(await ask("tmdb", { value: "abc" })));
    console.log("right key:", JSON.stringify(await ask("tmdb", { value: "0123456789abcdef0123456789abcdef" })));
    console.log("torrent:", JSON.stringify(await ask("link", { value: "magnet:?xt=urn:btih:00" })));
    console.log("addon:", JSON.stringify(await ask("link", { value: `${tv.base}/fx/manifest.json` })));
    await tv.wait(400);
    await tv.shot("s3-ask");
    await tv.key("ok");
    await tv.wait(800);
    console.log("answered:", JSON.stringify(await ask("addon")), JSON.stringify(await ask("state")));
    await tv.shot("s4-news");
    await tv.key("ok");
    await tv.wait(4000);
    await tv.until("document.querySelector('.su-row.on')", 20000);
    await tv.wait(1500);
    await tv.shot("s5-ready");
    console.log("page closed:", await fetch(page).then((answer) => answer.status, () => "nobody answers"));
    await tv.key("ok");
    await tv.wait(5000);
    await tv.shot("s6-home");
    console.log(await tv.js("location.hash+' '+document.querySelectorAll('.cp-card.drawn').length+' cards'"));
  } finally {
    helper.close();
    helper.closeAllConnections?.();
  }
};
