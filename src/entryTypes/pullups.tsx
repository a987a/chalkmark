// Weighted pull-ups. Use this file as the template for new strength exercises.
import { Text } from 'react-native';
import { ChartCard, LineChart } from '../charts';
import { maxBy, shortDate, type Entry } from '../logic';
import { Card, Empty, Field, Input, Label, Stepper } from '../ui';
import { C } from '../theme';
import { kg, SetList, setsText } from './sets';
import type { EntryType } from './index';

type PullUps = { weight: number; sets: number[]; notes: string }; // weight = added kg (negative = assisted)

function Form({ data, set }: { data: PullUps; set: (p: Partial<PullUps>) => void }) {
  return (
    <>
      <Label>Added weight</Label>
      <Card style={{ padding: 0 }}>
        <Field label="Weight" last>
          <Stepper value={data.weight} onChange={weight => set({ weight })} step={2.5} min={-50} max={200} suffix="kg" />
        </Field>
      </Card>
      <Label>Sets · reps</Label>
      <SetList sets={data.sets} onChange={sets => set({ sets })} unit="reps" />
      <Label>Notes</Label>
      <Input value={data.notes} onChangeText={notes => set({ notes })} placeholder="How it felt…" multiline />
    </>
  );
}

function Progress({ entries }: { entries: Entry[] }) {
  if (!entries.length) return null;
  const best = maxBy(entries, e => e.date, e => (e.data.sets.some((r: number) => r > 0) ? e.data.weight : null));
  if (!best.length) return null;
  const top = Math.max(...best.map(p => p.value));
  const gain = best.length > 1 ? top - best[0].value : 0;
  const reps = entries.reduce((n, e) => n + e.data.sets.reduce((a: number, b: number) => a + b, 0), 0);
  return (
    <ChartCard title="Weighted pull-ups" hint="heaviest added weight" big={kg(top)} delta={gain > 0 ? `▲ ${gain} kg` : undefined}>
      <LineChart data={best.map(p => ({ label: shortDate(p.key), value: p.value }))} color={pullups.color} format={v => `${Math.round(v * 10) / 10} kg`} />
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>{entries.length} sessions · {reps} total reps</Text>
    </ChartCard>
  );
}

export const pullups: EntryType = {
  id: 'pullups',
  label: 'Weighted pull-ups',
  icon: 'arrow-up',
  color: '#338ced',
  description: 'Weight, sets and reps',
  defaults: (last?: PullUps): PullUps => ({ weight: last?.weight ?? 10, sets: last?.sets ?? [5, 5, 5], notes: '' }),
  Form,
  summary: (d: PullUps) => ({ badge: 'PU', title: 'Weighted pull-ups', subtitle: `${kg(d.weight)} · ${setsText(d.sets, 'reps')}` }),
  details: (d: PullUps) => [['Added weight', kg(d.weight)], ['Sets', String(d.sets.length)], ['Reps', d.sets.join(' / ')]],
  Progress,
};
