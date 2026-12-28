// The first start of a new TV: the welcome page, the code, a phone that types keys and an addon, then Home.
// It uses the helpers of the packaged app: `npm run package:webos` first. SERVICE_NODE is the Node to run them with.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { options as curtain } from "./curtain.mjs";

const BUS = 2790;
export const options = {
  init: `window.PalmServiceBridge=function(){this.call=(url,body)=>{const part=url.match(/^luna:\\/\\/(.*)$/)[1];fetch("http://127.0.0.1:${BUS}/"+part,{method:"POST",body}).then((r)=>r.text()).then((text)=>this.onservicecallback(text))};this.cancel=()=>{}};`,
  outside(url) {
    if (url.includes("/3/configuration")) return { type: "application/json", body: "{}" };
    return curtain.outside(url);
  }
};

/** The packaged helpers, running; kill() stops them. */
export async function startHelpers() {
  const helpers = spawn(process.env.SERVICE_NODE || process.execPath, [fileURLToPath(new URL("helpers.cjs", import.meta.url)), String(BUS)], { stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((resolve) => helpers.stdout.once("data", (line) => resolve(console.log("helpers:", String(line).trim()))));
  return helpers;
}

export default async (tv) => {
  const helpers = await startHelpers();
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
    console.log("LinkSnappy without a network:", JSON.stringify(await ask("key", { service: "linksnappy", user: "viewer", value: "pass word" })));
    console.log("AI key without a network:", JSON.stringify(await ask("ai", { service: "openrouter", value: "sk-or-v1-0123456789012345678901234567890123456789" })));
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
    helpers.kill();
  }
};
