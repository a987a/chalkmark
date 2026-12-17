// Single-leg RDLs and pistol squats: sets of reps, assisted or not. Same form, separate entry types.
import type { FC } from 'react';
import { Text } from 'react-native';
import { ChartCard, LineChart } from '../charts';
import { maxBy, shortDate, type Entry } from '../logic';
import { C } from '../theme';
import { Input, Label, Segmented } from '../ui';
import { SetList, setsText } from './sets';
import type { EntryType } from './index';

type Legs = { sets: number[]; assisted: boolean; notes: string }; // sets = reps

function Form({ data, set }: { data: Legs; set: (p: Partial<Legs>) => void }) {
  return (
    <>
      <Label>Assistance</Label>
      <Segmented value={data.assisted ? 1 : 0} onChange={v => set({ assisted: v === 1 })}
        options={[{ value: 0, label: 'Unassisted' }, { value: 1, label: 'Assisted' }]} />
      <Label>Sets · reps</Label>
      <SetList sets={data.sets} onChange={sets => set({ sets })} unit="reps" />
      <Label>Notes</Label>
      <Input value={data.notes} onChangeText={notes => set({ notes })} placeholder="How it felt…" multiline />
    </>
  );
}

const total = (e: Entry) => (e.data.sets as number[]).reduce((a, b) => a + b, 0);

const progress = (label: string, color: string): FC<{ entries: Entry[] }> =>
  function Progress({ entries }) {
    if (!entries.length) return null;
    const daily = maxBy(entries, e => e.date, total);
    const top = Math.max(...daily.map(p => p.value));
    const gain = daily.length > 1 ? top - daily[0].value : 0;
    const free = entries.filter(e => !e.data.assisted);
    const bestSet = free.length ? Math.max(...free.flatMap(e => e.data.sets as number[])) : 0;
    return (
      <ChartCard title={label} hint="total reps per session" big={`${top} reps`} delta={gain > 0 ? `▲ ${gain} reps` : undefined}>
        <LineChart data={daily.map(p => ({ label: shortDate(p.key), value: p.value }))} color={color} format={v => `${Math.round(v)} reps`} />
        <Text style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>
          {entries.length} sessions · {free.length} unassisted{free.length ? ` · best unassisted set ${bestSet} reps` : ''}
        </Text>
      </ChartCard>
    );
  };

const legs = (id: string, label: string, badge: string, color: string): EntryType => ({
  id, label, color, icon: 'walk', description: 'Sets, reps, assisted or not',
  defaults: (last?: Legs): Legs => ({ sets: last?.sets ?? [8, 8, 8], assisted: last?.assisted ?? false, notes: '' }),
  Form,
  summary: (d: Legs) => ({ badge, title: label, subtitle: `${d.assisted ? 'Assisted' : 'Unassisted'} · ${setsText(d.sets, 'reps')}` }),
  details: (d: Legs) => [['Assistance', d.assisted ? 'Assisted' : 'Unassisted'], ['Sets', String(d.sets.length)], ['Reps', d.sets.join(' / ')]],
  Progress: progress(label, color),
});

export const slrdl = legs('slrdl', 'Single-leg RDLs', 'RDL', '#d28e05');
export const pistol = legs('pistol', 'Pistol squats', 'PS', '#eb6263');
