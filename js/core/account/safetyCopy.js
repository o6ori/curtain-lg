/**
 * Copies of what somebody made on this TV: one before a sign-in takes it off because the place belongs to somebody else,
 * and those the person asks for in Settings. The last few stay on the TV; as text one can go to a phone and come back.
 */
import { createIndexedDbHandle } from "../storage/indexedDbBackupHelpers.js";

export const SAFETY_COPIES = "curtain_safety_copies";
const STORE = "copies";
const KEPT = 3;
const FILE = "curtain-lg-copy";
const database = createIndexedDbHandle({ databaseName: SAFETY_COPIES, storeName: STORE, keyPath: "at", defaultTimeoutMs: 4000 });

/** What is kept outside localStorage and can't be fetched again. */
const DATABASES = [
  { name: "curtainShared", store: "texts" },
  { name: "nuvio_profile_scoped_store", store: "envelopes", keyPath: "key" }
];
/** A sign-in, and which account the TV belongs to, are no part of what somebody made on this TV. */
const NOT_KEPT = /^(access_token|refresh_token|curtainAccount$|curtainClearTv$|nuvio\.localStoreBackupKeys)/;

function everything(storage) {
  const values = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!NOT_KEPT.test(key)) values[key] = storage.getItem(key);
  }
  return values;
}

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = request.onblocked = () => reject(request.error || new Error("blocked"));
  });

async function openStore({ name, store, keyPath }, factory) {
  const request = factory.open(name, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(store, keyPath ? { keyPath } : undefined);
  return done(request);
}

async function readDatabases(factory) {
  const databases = {};
  for (const one of DATABASES) {
    const opened = await openStore(one, factory);
    try {
      const store = opened.transaction(one.store).objectStore(one.store);
      const [keys, values] = await Promise.all([done(store.getAllKeys()), done(store.getAll())]);
      databases[one.name] = keys.map((key, at) => [key, values[at]]);
    } finally {
      opened.close();
    }
  }
  return databases;
}

async function writeDatabases(databases, factory) {
  for (const one of DATABASES) {
    const opened = await openStore(one, factory);
    try {
      const work = opened.transaction(one.store, "readwrite");
      const store = work.objectStore(one.store);
      (databases?.[one.name] || []).forEach(([key, value]) => (one.keyPath ? store.put(value) : store.put(value, key)));
      await new Promise((resolve, reject) => {
        work.oncomplete = resolve;
        work.onerror = work.onabort = () => reject(work.error);
      });
    } finally {
      opened.close();
    }
  }
}

/** Everything as it is now. [about] says why the copy was made. */
export async function makeCopy(about, storage = globalThis.localStorage, factory = globalThis.indexedDB) {
  return { at: Date.now(), about, values: everything(storage), databases: factory ? await readDatabases(factory) : {} };
}

/** True once it is kept. The oldest make place, but never the one made at [spare]. */
export async function keepCopy(copy, spare = copy.at) {
  const opened = await database.open();
  if (!opened) return false;
  return Boolean(
    await database.withTransaction(opened, {
      mode: "readwrite",
      run: (store, tx, finish) => {
        store.put(copy);
        const keys = store.getAllKeys();
        keys.onsuccess = () => keys.result.slice(0, -KEPT).filter((at) => at !== spare).forEach((at) => store.delete(at));
        tx.oncomplete = () => finish(true);
      }
    })
  );
}

/** Nobody is there to try again, so what can't be read is left out. */
export async function saveSafetyCopy(about, storage = globalThis.localStorage) {
  return keepCopy(await makeCopy(about, storage).catch(() => makeCopy(about, storage, null)));
}

/** The copies on this TV, newest first. */
export async function keptCopies() {
  const opened = await database.open();
  if (!opened) return [];
  const copies = await database.withTransaction(opened, {
    mode: "readonly",
    run: (store, tx, finish) => {
      const all = store.getAll();
      all.onsuccess = () => finish(all.result);
    }
  });
  return (copies || []).sort((one, other) => other.at - one.at);
}

export const copyAsText = (copy) => JSON.stringify({ kind: FILE, version: 1, ...copy });

/** Null when [text] is no copy of this app. */
export function copyFromText(text) {
  try {
    const { kind, version, at, about, values, databases } = JSON.parse(text);
    const texts = values && typeof values === "object" && Object.values(values).every((value) => typeof value === "string");
    if (kind !== FILE || version !== 1 || !Number.isFinite(at) || !texts) return null;
    return { at, about: String(about || ""), values, databases: databases && typeof databases === "object" ? databases : {} };
  } catch (_) {
    return null;
  }
}

/** Puts [copy] on a TV that was just emptied. What says which TV this is stays. */
export async function putBack(copy, kept, storage = globalThis.localStorage, factory = globalThis.indexedDB) {
  Object.entries(copy.values).forEach(([key, value]) => {
    if (!NOT_KEPT.test(key) && !kept.includes(key)) storage.setItem(key, value);
  });
  if (factory) await writeDatabases(copy.databases, factory);
}
