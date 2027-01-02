import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = await readFile(path.join(rootDir, "boot-guard.js"), "utf8");

class FakeElement {
  constructor(tagName, document) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = document;
    this.style = { cssText: "" };
    this.children = [];
    this.parentNode = null;
    this.id = "";
    this.textContent = "";
    this.attributes = {};
    this.onblur = null;
    this.onclick = null;
    this.onfocus = null;
    this.onkeydown = null;
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const index = this.children.indexOf(child);
    if (index !== -1) {
      this.children.splice(index, 1);
      child.parentNode = null;
    }
    return child;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  insertAdjacentHTML(position, html) {
    this.innerHTML = (this.innerHTML || "") + html;
  }

  querySelector() {
    return null;
  }

  focus() {
    const previous = this.ownerDocument.activeElement;
    if (previous && previous !== this && previous.onblur) {
      previous.onblur();
    }
    this.ownerDocument.activeElement = this;
    if (this.onfocus) {
      this.onfocus();
    }
  }

  walk(callback) {
    callback(this);
    for (const child of this.children) {
      child.walk(callback);
    }
  }
}

function createHarness({
  platformVersion,
  userAgent,
  launchIntro = false,
  storage = {},
  extraWindow = {}
}) {
  const timers = [];
  const document = {
    activeElement: null,
    body: null,
    documentElement: null,
    readyState: "loading",
    writes: [],
    write(html) {
      document.writes.push(String(html));
    },
    createElement(tagName) {
      return new FakeElement(tagName, document);
    },
    getElementById(id) {
      let found = null;
      document.body.walk((element) => {
        if (!found && element.id === id) {
          found = element;
        }
      });
      return found;
    }
  };
  document.body = new FakeElement("body", document);
  document.documentElement = new FakeElement("html", document);

  const requests = [];
  const keyListeners = [];
  const window = {
    addEventListener(type, listener) {
      if (type === "keydown") keyListeners.push(listener);
    },
    removeEventListener(type, listener) {
      if (type === "keydown") assert.equal(keyListeners[0], listener);
    },
    clearTimeout() {},
    document,
    localStorage: { getItem: (key) => (key in storage ? storage[key] : null) },
    location: { reload() {} },
    navigator: { language: "en", languages: ["en"], userAgent },
    setTimeout: (callback, delay) => timers.push({ callback, delay }),
    tizen: {
      systeminfo: {
        getCapability: () => platformVersion
      }
    },
    webapis: {
      productinfo: {
        getFirmware: () => "T-INFOLINK2017",
        getModel: () => "UE55MU8500"
      }
    }
  };

  if (launchIntro) {
    window.Image = function FakeImage() {
      const image = document.createElement("img");
      requests.push(image);
      return image;
    };
  }

  Object.assign(window, extraWindow);
  const context = vm.createContext({ console, document, window });
  vm.runInContext(source, context, { filename: "boot-guard.js" });
  return { document, guard: window.NuvioBootGuard, timers, window, requests, keyListeners };
}

const options = {
  platform: "tizen",
  minVersion: 4,
  minChrome: 56,
  requiredLabel: "Samsung Tizen 4.0+ · Chromium 56+ (2018+)"
};

function buttons(document) {
  const result = [];
  document.body.walk((element) => {
    if (element.tagName === "BUTTON") {
      result.push(element);
    }
  });
  return result;
}

test("engine below the bundle target cannot offer Try anyway", () => {
  const { document, guard } = createHarness({
    platformVersion: "3.0",
    userAgent:
      "Mozilla/5.0 (SMART-TV; Linux; Tizen 3.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/47.0.2526.69 TV Safari/537.36"
  });
  let started = false;
  guard.runCompatibilityGate(options, () => {
    started = true;
  });

  assert.equal(started, false);
  const all = buttons(document);
  assert.deepEqual(
    all.map((button) => button.textContent),
    ["Close"]
  );
  assert.equal(all[0].style.background, "#ffffff");
  assert.equal(all[0].style.transform, "scale(1.1)");
});

test("engine that can parse the bundle keeps the Try anyway path with visible focus", () => {
  const { document, guard } = createHarness({
    platformVersion: "3.0",
    userAgent:
      "Mozilla/5.0 (SMART-TV; Linux; Tizen 3.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/56.0.2924.87 TV Safari/537.36"
  });
  guard.runCompatibilityGate(options, () => {});

  const [close, tryAnyway] = buttons(document);
  assert.equal(tryAnyway.textContent, "Try anyway");
  assert.equal(close.style.background, "#ffffff");
  assert.equal(tryAnyway.style.background, "#242424");

  close.onkeydown({ keyCode: 39, preventDefault() {}, stopPropagation() {} });

  assert.equal(document.activeElement, tryAnyway);
  assert.equal(close.style.background, "#242424");
  assert.equal(close.style.transform, "scale(1)");
  assert.equal(tryAnyway.style.background, "#ffffff");
  assert.equal(tryAnyway.style.color, "#121212");
  assert.equal(tryAnyway.style.transform, "scale(1.1)");
});

test("bundle selection stays on the ES5 build below Chromium 68", () => {
  const cases = [
    ["Chrome/38.0.2125.122", "app.bundle.legacy.js", "core-js.legacy.bundle.js"],
    ["Chrome/47.0.2526.69", "app.bundle.legacy.js", "core-js.legacy.bundle.js"],
    ["Chrome/53.0.2785.21", "app.bundle.legacy.js", "core-js.legacy.bundle.js"],
    ["Chrome/55.0.2883.87", "app.bundle.legacy.js", "core-js.legacy.bundle.js"],
    ["Chrome/67.0.3396.99", "app.bundle.legacy.js", "core-js.legacy.bundle.js"],
    ["Chromium/68.0.3440.106", "app.bundle.js", "core-js.bundle.js"],
    ["", "app.bundle.legacy.js", "core-js.legacy.bundle.js"]
  ];

  for (const [engine, appBundle, coreJsBundle] of cases) {
    const { guard } = createHarness({
      platformVersion: "3.0",
      userAgent: `Mozilla/5.0 (SMART-TV; Linux; Tizen 3.0) AppleWebKit/537.36 ${engine} TV Safari/537.36`
    });
    assert.equal(guard.resolveAppBundle(), appBundle, engine || "unknown engine");
    assert.equal(guard.resolveCoreJsBundle(), coreJsBundle, engine || "unknown engine");
  }

  const tizen9WithoutChrome = createHarness({
    platformVersion: "9.0",
    userAgent:
      "Mozilla/5.0 (SMART-TV; LINUX; Tizen 9.0) AppleWebKit/537.36 (KHTML, like Gecko) 120.0.6099.5/9.0 TV Safari/537.36"
  });
  assert.equal(tizen9WithoutChrome.guard.resolveAppBundle(), "app.bundle.js");
  assert.equal(tizen9WithoutChrome.guard.resolveCoreJsBundle(), "core-js.bundle.js");
  assert.equal(tizen9WithoutChrome.guard.isLegacyBundleRuntimeForEngine(), false);

  const tizen3WithoutChrome = createHarness({
    platformVersion: "3.0",
    userAgent:
      "Mozilla/5.0 (SMART-TV; LINUX; Tizen 3.0) AppleWebKit/537.36 (KHTML, like Gecko) Version/3.0 TV Safari/537.36"
  });
  assert.equal(tizen3WithoutChrome.guard.resolveAppBundle(), "app.bundle.legacy.js");
  assert.equal(tizen3WithoutChrome.guard.resolveCoreJsBundle(), "core-js.legacy.bundle.js");
  assert.equal(tizen3WithoutChrome.guard.isLegacyBundleRuntimeForEngine(), true);
});

test("update overlays keep the bundle pair staged by the previous selector", () => {
  const userAgent =
    "Mozilla/5.0 (SMART-TV; LINUX; Tizen 9.0) AppleWebKit/537.36 (KHTML, like Gecko) 120.0.6099.5/9.0 TV Safari/537.36";
  const cases = [
    [{ next: { version: "1.7.1" } }, "app.bundle.legacy.js", "core-js.legacy.bundle.js"],
    [
      { next: { version: "1.7.1", bundleRuntime: "legacy" } },
      "app.bundle.legacy.js",
      "core-js.legacy.bundle.js"
    ],
    [{ next: { version: "1.7.1", bundleRuntime: "modern" } }, "app.bundle.js", "core-js.bundle.js"],
    [
      { active: { version: "1.7.1", bundleRuntime: "modern" } },
      "app.bundle.js",
      "core-js.bundle.js"
    ]
  ];
  for (const [state, appBundle, coreJsBundle] of cases) {
    const { guard } = createHarness({
      platformVersion: "9.0",
      userAgent,
      extraWindow: {
        NuvioUpdateLoader: {
          fromUpdate: true,
          running: "1.7.1",
          read: () => state
        }
      }
    });
    assert.equal(guard.resolveAppBundle(), appBundle);
    assert.equal(guard.resolveCoreJsBundle(), coreJsBundle);
  }
});

test("runtime script writer keeps the deferred order for legacy and modern engines", () => {
  const legacy = createHarness({
    platformVersion: "3.0",
    userAgent: "Mozilla/5.0 (SMART-TV; Linux; Tizen 3.0) Chrome/38.0.2125.122 TV Safari/537.36"
  });
  legacy.guard.writeCoreJsScript(true);
  legacy.guard.writeAppBundleScript(true);
  assert.match(legacy.document.writes[0], /core-js\.legacy\.bundle\.js/);
  assert.match(legacy.document.writes[0], /\bdefer\b/);
  assert.match(legacy.document.writes[1], /app\.bundle\.legacy\.js/);

  const modern = createHarness({
    platformVersion: "5.0",
    userAgent: "Mozilla/5.0 (SMART-TV; Linux; Tizen 5.5) Chrome/69.0.3497.106 TV Safari/537.36"
  });
  modern.guard.writeCoreJsScript(false);
  modern.guard.writeAppBundleScript(false);
  assert.match(modern.document.writes[0], /core-js\.bundle\.js/);
  assert.doesNotMatch(modern.document.writes[0], /legacy/);
  assert.match(modern.document.writes[1], /app\.bundle\.js/);
  assert.doesNotMatch(modern.document.writes[1], /legacy/);
  for (const tag of [...legacy.document.writes, ...modern.document.writes]) {
    assert.ok(tag.endsWith("</script>"), "the parser must see the following startup script");
  }
});

test("webOS 3 with Chromium 38 passes the new compatibility floor", () => {
  const { guard } = createHarness({
    platformVersion: "",
    userAgent:
      "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/38.0.2125.122 Safari/537.36 WebAppManager"
  });
  let started = false;
  guard.runCompatibilityGate(
    {
      platform: "webos",
      minVersion: 3,
      minChrome: 38,
      requiredLabel: "LG webOS 3.0.0+ · Chromium 38+ (2016+)"
    },
    () => {
      started = true;
    }
  );
  assert.equal(started, true);
});

test("boot error retry shows a visible focus state", () => {
  const { document, guard } = createHarness({
    platformVersion: "5.5",
    userAgent:
      "Mozilla/5.0 (SMART-TV; Linux; Tizen 5.5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/69.0.3497.106 TV Safari/537.36"
  });
  guard.fail("Something went wrong", "SyntaxError", "BOOT-RUNTIME");

  const [retry] = buttons(document);
  assert.equal(retry.textContent, "Retry");
  assert.equal(document.activeElement, retry);
  assert.equal(retry.style.background, "#ffffff");
  assert.equal(retry.style.color, "#121212");
  assert.equal(retry.style.transform, "scale(1.1)");
});

test("only the first mounted route fades and releases the startup splash", () => {
  const { document, guard, timers } = createHarness({});
  const splash = document.getElementById("nuvio-startup-splash");
  assert.equal(splash.attributes["aria-hidden"], "true");
  guard.stage("Restoring session");
  assert.equal(document.getElementById(splash.id), splash);
  guard.ready();
  assert.equal(guard.isActive(), false);
  assert.equal(splash.style.opacity, "0");
  guard.ready();
  assert.equal(timers.length, 1);
  assert.equal(timers[0].delay, 400);
  timers[0].callback();
  assert.equal(document.getElementById(splash.id), null);
  guard.ready();
  assert.equal(timers.length, 1);
});

test("direct Home keeps the splash until its loading gate releases or another route mounts", () => {
  const { document, guard, timers } = createHarness({});
  guard.ready(true);
  assert.equal(guard.isActive(), false);
  assert.equal(guard.isSplashVisible(), true);
  assert.equal(timers.length, 0);
  assert.ok(document.getElementById("nuvio-startup-splash"));
  guard.ready(false);
  assert.equal(guard.isSplashVisible(), false);
  assert.equal(timers.length, 1);
  timers[0].callback();
  assert.equal(document.getElementById("nuvio-startup-splash"), null);
});

const MODERN_TV = "Mozilla/5.0 (SMART-TV; Linux; Tizen 6.5) Chrome/85.0.4183.93 TV Safari/537.36";

test("without the Startup Splash only the launch frame shows and Home keeps its loader", () => {
  const { document, guard, timers, requests } = createHarness({
    launchIntro: true,
    userAgent: MODERN_TV,
    storage: { startupSplashEnabled: "false" }
  });
  const splash = document.getElementById("nuvio-startup-splash");
  assert.equal(splash.className, "is-launch-intro is-launch-intro-off");
  assert.equal(requests.length, 0);
  assert.equal(guard.isStartupSplashEnabled(), false);
  guard.ready(true);
  assert.equal(splash.style.opacity, "0");
  assert.equal(timers.at(-1).delay, 400);
});

test("a pre-2018 Samsung TV without a Chrome token keeps the static icon", () => {
  const { document, requests } = createHarness({
    launchIntro: true,
    userAgent:
      "Mozilla/5.0 (SMART-TV; LINUX; Tizen 3.0) AppleWebKit/537.36 (KHTML, like Gecko) Version/5.0 TV Safari/537.36"
  });
  assert.equal(
    document.getElementById("nuvio-startup-splash").className,
    "is-launch-intro is-launch-intro-static"
  );
  assert.equal(requests.length, 0);
});

test("startup failures reveal Retry immediately", () => {
  const { document, guard } = createHarness({});
  guard.scriptFailed("app.bundle.js");
  assert.equal(document.getElementById("nuvio-startup-splash"), null);
  assert.equal(buttons(document)[0].textContent, "Retry");
});

test("unsupported device controls are never covered by launch artwork", () => {
  const { document, guard } = createHarness({ platformVersion: "3.0", userAgent: "Chrome/47.0" });
  guard.runCompatibilityGate(options, () => {});
  assert.equal(document.getElementById("nuvio-startup-splash"), null);
  assert.equal(buttons(document)[0].textContent, "Close");
});

/** The spotlights as boot-guard.js sees them, with what it asked of them. */
function spotlights({ ownThread = true, storage = {}, userAgent = MODERN_WEBOS } = {}) {
  const asked = [];
  const harness = createHarness({
    launchIntro: true,
    userAgent,
    storage,
    extraWindow: {
      CurtainOpening: {
        start(options) {
          asked.push(options.sound ? "start" : "start silent");
          return { ownThread, open: () => asked.push("open"), remove: () => asked.push("remove") };
        }
      }
    }
  });
  return { ...harness, asked };
}

const MODERN_WEBOS =
  "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.88 Safari/537.36";

test("the spotlights start with the page and open once a page stands behind them", () => {
  const { asked, guard } = spotlights();
  assert.deepEqual(asked, ["start"]);
  guard.ready(true);
  assert.deepEqual(asked, ["start"], "Home is still loading");
  guard.ready(false);
  assert.deepEqual(asked, ["start", "open"]);
});

test("the spotlights can be silent or stay away", () => {
  assert.deepEqual(spotlights({ storage: { startupSoundEnabled: "false" } }).asked, ["start silent"]);
  assert.deepEqual(spotlights({ storage: { startupSplashEnabled: "false" } }).asked, []);
});

test("an error is never covered by the spotlights", () => {
  const { asked, guard } = spotlights();
  guard.scriptFailed("app.bundle.js");
  assert.deepEqual(asked, ["start", "remove"]);
});

test("the Home of last time stands there only where the start goes past the profiles", () => {
  const kept = JSON.stringify({ format: 2, profile: "1", width: 1920, locale: "en", html: "<div></div>" });
  const start = (storage) =>
    createHarness({
      userAgent: MODERN_WEBOS,
      storage: { "nuvio.homePicture": kept, activeProfileId: '"1"', ...storage },
      extraWindow: { innerWidth: 1920 }
    }).guard.isHomePicture();
  assert.equal(start({}), false);
  assert.equal(start({ openWithLastProfile: "true" }), true);
});
