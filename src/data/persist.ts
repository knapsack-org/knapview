import type { Slot } from './normalize';

/** FR-09: remember the last loaded run files in IndexedDB so a page reload keeps them. */
const DB_NAME = 'knapsack-benchmark-viewer';
const STORE = 'runs';

export interface SavedRun {
  slot: Slot;
  fileName: string;
  text: string;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE))
        req.result.createObjectStore(STORE, { keyPath: 'slot' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB error'));
  });
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB error'));
        t.oncomplete = () => db.close();
      }),
  );
}

// Persistence is a convenience: every failure is swallowed and the app keeps working without it.

export async function saveRun(saved: SavedRun): Promise<void> {
  try {
    await tx('readwrite', (s) => s.put(saved));
  } catch {
    /* ignore */
  }
}

export async function removeSaved(slot: Slot): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete(slot));
  } catch {
    /* ignore */
  }
}

export async function loadSaved(): Promise<SavedRun[]> {
  try {
    return (await tx<SavedRun[]>('readonly', (s) => s.getAll() as IDBRequest<SavedRun[]>)) ?? [];
  } catch {
    return [];
  }
}
