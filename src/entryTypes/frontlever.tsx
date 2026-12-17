// Front lever holds: a progression and the seconds held in each set.
import { Text } from 'react-native';
import { ChartCard, LineChart } from '../charts';
import { maxBy, shortDate, type Entry } from '../logic';
import { C } from '../theme';
import { Chips, Input, Label } from '../ui';
import { SetList, setsText } from './sets';
import type { EntryType } from './index';

const VARIATIONS = ['Tuck', 'Advanced Tuck', 'Straddle', 'Halflay', 'Full']; // easiest → hardest
type FrontLever = { variation: string; sets: number[]; notes: string }; // sets = seconds

function Form({ data, set }: { data: FrontLever; set: (p: Partial<FrontLever>) => void }) {
  return (
    <>
      <Label>Variation · easiest → hardest</Label>
      <Chips single options={VARIATIONS} value={[data.variation]} onChange={v => v[0] && set({ variation: v[0] })} />
      <Label>Sets · seconds</Label>
      <SetList sets={data.sets} onChange={sets => set({ sets })} unit="sec" />
      <Label>Notes</Label>
      <Input value={data.notes} onChangeText={notes => set({ notes })} placeholder="How it felt…" multiline />
    </>
  );
}

const level = (e: Entry) => VARIATIONS.indexOf(e.data.variation);
const held = (e: Entry) => e.data.sets.some((t: number) => t > 0);

function Progress({ entries }: { entries: Entry[] }) {
  const daily = maxBy(entries, e => e.date, e => (held(e) && level(e) >= 0 ? level(e) : null));
  if (!daily.length) return null;
  const top = Math.max(...daily.map(p => p.value));
  const gain = daily.length > 1 ? top - daily[0].value : 0;
  const longest = Math.max(...entries.filter(e => level(e) === top).flatMap(e => e.data.sets as number[]));
  return (
    <ChartCard title="Front lever" hint="hardest variation held" big={VARIATIONS[top]} delta={gain > 0 ? `▲ ${gain} step${gain > 1 ? 's' : ''}` : undefined}>
      <LineChart data={daily.map(p => ({ label: shortDate(p.key), value: p.value }))} color={frontlever.color} format={v => VARIATIONS[Math.round(v)] ?? ''} />
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>Longest {VARIATIONS[top].toLowerCase()} hold: {longest} s · {entries.length} sessions</Text>
    </ChartCard>
  );
}

export const frontlever: EntryType = {
  id: 'frontlever',
  label: 'Front lever',
  icon: 'body',
  color: '#e24d8b',
  description: 'Variation, sets and seconds',
  defaults: (last?: FrontLever): FrontLever => ({ variation: last?.variation ?? 'Tuck', sets: last?.sets ?? [10, 10, 10], notes: '' }),
  Form,
  summary: (d: FrontLever) => ({ badge: 'FL', title: `Front lever · ${d.variation}`, subtitle: setsText(d.sets, 's') }),
  details: (d: FrontLever) => [['Variation', d.variation], ['Sets', String(d.sets.length)], ['Seconds', d.sets.join(' / ')]],
  Progress,
};
