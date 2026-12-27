/** What a sign-in takes off this TV because the place belongs to somebody else is kept aside first, the last few times. */
import { createIndexedDbHandle } from "../storage/indexedDbBackupHelpers.js";

export const SAFETY_COPIES = "curtain_safety_copies";
const STORE = "copies";
const KEPT = 3;
const database = createIndexedDbHandle({ databaseName: SAFETY_COPIES, storeName: STORE, keyPath: "at", defaultTimeoutMs: 4000 });

function everything(storage) {
  const values = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    // A sign-in is no part of what somebody made on this TV.
    if (!/^(access_token|refresh_token|nuvio\.localStoreBackupKeys)/.test(key)) values[key] = storage.getItem(key);
  }
  return values;
}

/** True once the copy is written. [about] says why it was made. */
export async function saveSafetyCopy(about, storage = globalThis.localStorage) {
  const opened = await database.open();
  if (!opened) return false;
  const copy = { at: Date.now(), about, values: everything(storage) };
  return database.withTransaction(opened, {
    mode: "readwrite",
    run: (store, tx, finish) => {
      store.put(copy);
      const keys = store.getAllKeys();
      keys.onsuccess = () => keys.result.slice(0, -KEPT).forEach((at) => store.delete(at));
      tx.oncomplete = () => finish(true);
    }
  });
}
