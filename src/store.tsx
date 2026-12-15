// All logged entries, saved on the phone. Videos are copied into the app's own folder
// (in the Home Screen web app: into the browser's IndexedDB, see webVideos.ts).
//
// DATA SAFETY — read before changing this file:
// - Never rename KEY or SAFETY_KEY, or app.json "slug": the saved log is found by them.
// - Changing the saved shape? Bump SCHEMA and add an upgrade step in logic.ts (tested in logic.test.ts).
// - Nothing is written until the saved log has loaded and upgraded, so a failed load can't overwrite it.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { notify } from './dialog';
import { mergeEntries, SCHEMA, todayKey, upgrade, type Entry } from './logic';
import { deleteVideo, getVideo, pendingFiles, persistStorage, putVideo } from './webVideos';

const KEY = 'chalkmark.entries.v1';
const LEGACY_KEYS = ['sendlog.entries.v1']; // where builds before the Chalkmark rename saved; read once, never deleted
const SAFETY_KEY = 'chalkmark.safety'; // { savedOn: 'YYYY-MM-DD', raw: string } — the log as it was at the start of the day
const web = Platform.OS === 'web';

type Store = {
  entries: Entry[];
  ready: boolean;
  save: (e: Entry) => Promise<void>; // add or replace by id
  remove: (id: string) => Promise<void>;
  /** Add entries from a backup. Existing entries are never changed. Returns how many were new. */
  importEntries: (list: Entry[]) => Promise<number>;
  /** The automatic copy of the log from the start of the last day you opened the app. */
  safetyCopy: () => Promise<{ savedOn: string; entries: Entry[] } | null>;
};

const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Only the file name is stored: iOS can move the app folder between updates, so absolute paths go stale.
const videoDir = () => new Directory(Paths.document, 'videos');
const isStored = (v: string) => !v.includes('/');

/** A playable URI for an entry's video, or null when the file isn't on this phone (e.g. restored from a backup). */
export async function resolveVideo(v: string): Promise<string | null> {
  if (!isStored(v)) return v; // just picked, not saved yet
  if (web) {
    const blob = await getVideo(v).catch(() => undefined);
    return blob ? URL.createObjectURL(blob) : null;
  }
  try {
    const f = new File(videoDir(), v);
    return f.exists ? f.uri : null;
  } catch {
    return null;
  }
}

async function keepVideo(entryId: string, v: string | undefined): Promise<string | undefined> {
  if (!v || isStored(v)) return v;
  if (web) {
    const blob = pendingFiles.get(v);
    if (!blob) throw new Error('The picked video is no longer available. Attach it again.');
    const name = `${entryId}-${Date.now()}.${blob.type.includes('quicktime') ? 'mov' : 'mp4'}`;
    await putVideo(name, blob);
    pendingFiles.delete(v);
    return name;
  }
  const dir = videoDir();
  if (!dir.exists) dir.create();
  const ext = (v.split('?')[0].match(/\.(\w{2,4})$/)?.[1] ?? 'mov').toLowerCase();
  const dest = new File(dir, `${entryId}-${Date.now()}.${ext}`);
  await new File(v).copy(dest);
  return dest.name;
}

function dropVideo(v: string | undefined) {
  if (!v || !isStored(v)) return;
  if (web) return void deleteVideo(v).catch(() => {}); // a missing video is fine; nothing to lose
  try {
    const f = new File(videoDir(), v);
    if (f.exists) f.delete();
  } catch {}
}

export function StoreProvider({ children, normalize = e => e }: { children: ReactNode; normalize?: (e: Entry) => Entry }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [ready, setReady] = useState(false);
  const ref = useRef<Entry[]>([]);

  useEffect(() => {
    if (web) persistStorage();
    (async () => {
      let raw = await AsyncStorage.getItem(KEY);
      for (const k of LEGACY_KEYS) raw ??= await AsyncStorage.getItem(k);
      const parsed = raw ? JSON.parse(raw) : { version: SCHEMA, entries: [] };
      const doc = upgrade(parsed);
      // Keep an untouched copy of today's starting log, and always before an upgrade changes anything.
      const changed = raw != null && (parsed.version !== SCHEMA || doc.entries.length !== (parsed.entries ?? parsed).length);
      const safety = JSON.parse((await AsyncStorage.getItem(SAFETY_KEY)) ?? 'null');
      if (raw && (changed || safety?.savedOn !== todayKey())) await AsyncStorage.setItem(SAFETY_KEY, JSON.stringify({ savedOn: todayKey(), raw }));
      const list = doc.entries.map(normalize);
      ref.current = list;
      setEntries(list);
      setReady(true);
    })().catch(err =>
      // Never mark ready on a failed load: writing would overwrite the saved log.
      notify('Could not load your log', `${err?.message ?? err}\n\nYour saved data has not been changed.`),
    );
  }, []);

  const commit = async (list: Entry[]) => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ version: SCHEMA, entries: list }));
    ref.current = list;
    setEntries(list);
  };

  const save = async (e: Entry) => {
    if (!ready) throw new Error('Your log has not loaded, so nothing was saved.');
    const old = ref.current.find(x => x.id === e.id);
    const video = await keepVideo(e.id, e.data.video);
    const next = { ...e, data: { ...e.data, video } };
    await commit(old ? ref.current.map(x => (x.id === e.id ? next : x)) : [...ref.current, next]);
    if (old?.data.video && old.data.video !== video) dropVideo(old.data.video); // only after the new log is saved
  };

  const remove = async (id: string) => {
    if (!ready) return;
    const video = ref.current.find(x => x.id === id)?.data.video;
    await commit(ref.current.filter(x => x.id !== id));
    dropVideo(video);
  };

  const importEntries = async (list: Entry[]) => {
    if (!ready) throw new Error('Your log has not loaded yet.');
    const { entries: merged, added } = mergeEntries(ref.current, list.map(normalize));
    if (added) await commit(merged);
    return added;
  };

  const safetyCopy = async () => {
    const s = JSON.parse((await AsyncStorage.getItem(SAFETY_KEY)) ?? 'null');
    return s ? { savedOn: s.savedOn as string, entries: upgrade(JSON.parse(s.raw)).entries } : null;
  };

  return <Ctx.Provider value={{ entries, ready, save, remove, importEntries, safetyCopy }}>{children}</Ctx.Provider>;
}
