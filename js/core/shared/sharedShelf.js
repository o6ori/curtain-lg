/**
 * Where the shared code's own files are kept. localStorage is a few MB for the whole app and what the picks remember
 * grows, so they are in IndexedDB; without it they last until the app is closed.
 */
const DATABASE = "curtainShared";
const STORE = "texts";
const WRITE_AFTER_MS = 400;

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

function openDatabase(factory) {
  const request = factory.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE);
  return done(request);
}

export async function openSharedShelf(factory = globalThis.indexedDB) {
  const saved = {};
  let database = null;
  try {
    database = await openDatabase(factory);
    const store = database.transaction(STORE).objectStore(STORE);
    const [names, texts] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
    names.forEach((name, at) => {
      saved[name] = texts[at];
    });
  } catch (error) {
    console.warn("Shared code: nothing is kept after closing", error);
  }

  const waiting = new Map();
  let timer = null;
  let last = Promise.resolve();

  function flush() {
    clearTimeout(timer);
    timer = null;
    if (!database || !waiting.size) return last;
    const changes = [...waiting];
    waiting.clear();
    last = new Promise((resolve) => {
      const work = database.transaction(STORE, "readwrite");
      const store = work.objectStore(STORE);
      changes.forEach(([name, text]) => (text == null ? store.delete(name) : store.put(text, name)));
      work.oncomplete = resolve;
      work.onerror = work.onabort = () => {
        console.warn("Shared code: saving failed", work.error);
        resolve();
      };
    });
    return last;
  }

  return {
    saved,
    flush,
    changed(name, text) {
      waiting.set(name, text);
      if (!timer) timer = setTimeout(flush, WRITE_AFTER_MS);
    }
  };
}
