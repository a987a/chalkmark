// Web app only: videos are kept in the browser's IndexedDB on the phone, keyed by file name.
// Never rename DB or STORE: saved videos are found by them.
const DB = 'chalkmark-videos';
const STORE = 'videos';

/** Files picked this session, by their temporary blob: URL, until the entry is saved. */
export const pendingFiles = new Map<string, Blob>();

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error('Video storage failed'));
  });
}

export const putVideo = (name: string, blob: Blob) => run('readwrite', s => s.put(blob, name));
export const getVideo = (name: string) => run<Blob | undefined>('readonly', s => s.get(name));
export const deleteVideo = (name: string) => run('readwrite', s => s.delete(name));

/** A saved video as a File for the iOS share sheet ("Save Video" puts it in Photos). */
export async function videoFile(name: string): Promise<File | null> {
  const blob = await getVideo(name);
  return blob ? new File([blob], name, { type: blob.type || 'video/mp4' }) : null;
}

/** Ask the browser not to clear the app's storage when space runs low. */
export const persistStorage = () => navigator.storage?.persist?.().catch(() => false);
