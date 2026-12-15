// Pure helpers (no React / native imports) so they can be unit-tested with plain Node.

export type Entry = {
  id: string;
  type: string; // key in src/entryTypes registry
  date: string; // 'YYYY-MM-DD', local day the entry belongs to
  createdAt: number;
  data: any; // shape owned by the entry type
};

// ---------- grades ----------
// Index = V grade. Common bouldering V ↔ Font conversion.
export const FONT = ['4', '5', '5+', '6A/6A+', '6B/6B+', '6C/6C+', '7A', '7A+', '7B/7B+', '7C', '7C+', '8A', '8A+', '8B', '8B+', '8C', '8C+', '9A'];
export const vLabel = (g: number) => `V${g}`;
export const fontLabel = (g: number) => FONT[g] ?? '?';

// ---------- dates (all local time, keyed as YYYY-MM-DD) ----------
const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const todayKey = () => dayKey(new Date());
export const addDays = (k: string, n: number) => {
  const d = parseDay(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
};
/** Monday of the week containing day k. */
export const weekOf = (k: string) => {
  const d = parseDay(k);
  return addDays(k, -((d.getDay() + 6) % 7));
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const shortDate = (k: string) => {
  const d = parseDay(k);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};
export const longDate = (k: string) => `${DAYS[parseDay(k).getDay()]}, ${shortDate(k)}`;
export const monthTitle = (y: number, m: number) =>
  `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m]} ${y}`;

// ---------- progress maths ----------
export type Range = '4W' | '3M' | '1Y' | 'All';
export const rangeStart = (r: Range, today: string) =>
  r === '4W' ? addDays(weekOf(today), -21) : r === '3M' ? addDays(today, -91) : r === '1Y' ? addDays(today, -365) : '0000-00-00';

export const inRange = (entries: Entry[], r: Range, today: string) => {
  const from = rangeStart(r, today);
  return entries.filter(e => e.date >= from && e.date <= today);
};

export type Point = { key: string; value: number };

/** Highest value per bucket (bucket = week or day), sorted by bucket. */
export function maxBy(entries: Entry[], bucket: (e: Entry) => string, value: (e: Entry) => number | null): Point[] {
  const m = new Map<string, number>();
  for (const e of entries) {
    const v = value(e);
    if (v == null) continue;
    const k = bucket(e);
    m.set(k, Math.max(m.get(k) ?? -Infinity, v));
  }
  return [...m].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([key, value]) => ({ key, value }));
}

/** Count occurrences of each tag; `tags` may return one or many. Sorted by count, highest first. */
export function countTags(entries: Entry[], tags: (e: Entry) => string[] | string | undefined): Point[] {
  const m = new Map<string, number>();
  for (const e of entries) {
    const t = tags(e);
    for (const k of Array.isArray(t) ? t : t ? [t] : []) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m].sort((a, b) => b[1] - a[1]).map(([key, value]) => ({ key, value }));
}

/** Distinct training days per week across the range, including empty weeks. */
export function daysPerWeek(entries: Entry[], from: string, to: string): Point[] {
  const first = entries.reduce((min, e) => (e.date < min ? e.date : min), to);
  const start = weekOf(from > first ? from : first);
  const days = new Map<string, Set<string>>();
  for (const e of entries) {
    const w = weekOf(e.date);
    if (!days.has(w)) days.set(w, new Set());
    days.get(w)!.add(e.date);
  }
  const out: Point[] = [];
  for (let w = start; w <= to; w = addDays(w, 7)) out.push({ key: w, value: days.get(w)?.size ?? 0 });
  return out;
}

// ---------- saved-data format ----------
// The log is saved as { version, entries }. When the shape of saved data changes, bump SCHEMA and
// add a step to UPGRADES that turns version N into N+1. Old data is upgraded on load; it is never thrown away.
export const SCHEMA = 1;
export type Saved = { version: number; entries: Entry[] };

const UPGRADES: Record<number, (doc: any) => any> = {
  0: doc => ({ version: 1, entries: doc.entries }), // first release saved a bare array
};

const isEntry = (x: any): x is Entry =>
  !!x && typeof x.id === 'string' && typeof x.type === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && !!x.data && typeof x.data === 'object';

/** Read any saved or exported log and bring it up to the current format. */
export function upgrade(raw: unknown): Saved {
  let doc: any = Array.isArray(raw) ? { version: 0, entries: raw } : raw;
  if (!doc || typeof doc !== 'object' || !Array.isArray(doc.entries) || typeof doc.version !== 'number') throw new Error('Not a Chalkmark log');
  if (doc.version > SCHEMA) throw new Error(`This log was saved by a newer version of Chalkmark (format ${doc.version}). Update the app first.`);
  while (doc.version < SCHEMA) doc = UPGRADES[doc.version](doc);
  return { version: SCHEMA, entries: doc.entries.filter(isEntry) };
}

/** Add entries whose id isn't already there. Never overwrites or removes, so restoring a backup can't lose anything. */
export function mergeEntries(current: Entry[], incoming: Entry[]) {
  const have = new Set(current.map(e => e.id));
  const fresh = incoming.filter(e => !have.has(e.id) && have.add(e.id));
  return { entries: [...current, ...fresh], added: fresh.length };
}
