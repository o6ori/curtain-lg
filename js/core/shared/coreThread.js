/**
 * Opens the thread of the shared code (coreWorker.js). index.html does it before anything else, so that the thread reads
 * the shared code while the page is still reading its own.
 */
export const FOLDER = "assets/curtain/";
/** A thread says so as soon as it runs, before it reads anything large. */
const COMES_WITHIN_MS = 6000;
const TOLD_WITHIN_MS = 500;

export function loadScript(name) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${FOLDER}${name}.js`;
    const end = (act) => () => {
      script.remove();
      act();
    };
    script.onload = end(resolve);
    script.onerror = end(() => reject(new Error(`${name}.js did not load`)));
    document.head.appendChild(script);
  });
}

function running(worker) {
  return new Promise((resolve, reject) => {
    const never = () => reject(new Error("the thread did not start"));
    // The page may have been too busy to hear of it: then the word is there already and comes first.
    let timer = setTimeout(() => (timer = setTimeout(never, TOLD_WITHIN_MS)), COMES_WITHIN_MS);
    worker.onmessage = ({ data }) => {
      if (!data?.here) return;
      clearTimeout(timer);
      resolve(worker);
    };
    worker.onerror = () => {
      clearTimeout(timer);
      never();
    };
  }).catch((error) => {
    worker.terminate();
    throw error;
  });
}

const fromFile = async () => running(new Worker(`${FOLDER}host.js`));

/** A page out of a file may not start a thread from another one, but from a text it holds. */
async function fromText() {
  const names = ["core", "data", "texts", "host"];
  await Promise.all(names.map((name) => loadScript(`${name}.text`)));
  const texts = names.map((name) => window.CurtainCode[name]);
  delete window.CurtainCode;
  const address = URL.createObjectURL(new Blob(texts, { type: "text/javascript" }));
  try {
    return await running(new Worker(address));
  } finally {
    URL.revokeObjectURL(address);
  }
}

/** Null where there is no way to have one. */
export async function openThread() {
  for (const open of typeof Worker === "function" ? [fromFile, fromText] : []) {
    try {
      return await open();
    } catch (error) {
      console.warn("The shared code:", error.message);
    }
  }
  return null;
}
