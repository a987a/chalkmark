// Repeaters: hang on / rest off, several reps per set, on an edge. Weight in lbs.
import { useState } from 'react';
import { Text } from 'react-native';
import { ChartCard, LineChart } from '../charts';
import { maxBy, shortDate, type Entry } from '../logic';
import { C } from '../theme';
import { Card, Field, Input, Label, Segmented, Stepper } from '../ui';
import type { EntryType } from './index';

type Repeaters = { sets: number; reps: number; on: number; off: number; edge: number; weight: number; notes: string }; // on/off = seconds, weight = added lbs
const lbs = (w: number) => (w > 0 ? `+${w} lbs` : w < 0 ? `${w} lbs` : 'bodyweight');

function Form({ data, set }: { data: Repeaters; set: (p: Partial<Repeaters>) => void }) {
  return (
    <>
      <Label>Workout</Label>
      <Card style={{ padding: 0 }}>
        <Field label="Sets"><Stepper value={data.sets} onChange={sets => set({ sets })} min={1} max={30} /></Field>
        <Field label="Reps per set"><Stepper value={data.reps} onChange={reps => set({ reps })} min={1} max={30} /></Field>
        <Field label="Time on"><Stepper value={data.on} onChange={on => set({ on })} min={1} max={120} suffix="s" /></Field>
        <Field label="Time off" last><Stepper value={data.off} onChange={off => set({ off })} min={0} max={300} suffix="s" /></Field>
      </Card>
      <Label>Edge and weight</Label>
      <Card style={{ padding: 0 }}>
        <Field label="Edge depth"><Stepper value={data.edge} onChange={edge => set({ edge })} min={3} max={60} suffix="mm" /></Field>
        <Field label="Added weight" last><Stepper value={data.weight} onChange={weight => set({ weight })} step={5} min={-100} max={400} suffix="lbs" /></Field>
      </Card>
      <Label>Notes</Label>
      <Input value={data.notes} onChangeText={notes => set({ notes })} placeholder="How it felt…" multiline />
    </>
  );
}

function Progress({ entries }: { entries: Entry[] }) {
  // Weight only compares on the same edge, so chart one edge at a time.
  const edges = [...new Set(entries.map(e => e.data.edge as number))].sort((a, b) => a - b);
  const [picked, setPicked] = useState<number | null>(null);
  if (!edges.length) return null;
  const edge = picked != null && edges.includes(picked) ? picked : entries[entries.length - 1].data.edge;
  const same = entries.filter(e => e.data.edge === edge);
  const best = maxBy(same, e => e.date, e => e.data.weight);
  const top = Math.max(...best.map(p => p.value));
  const gain = best.length > 1 ? top - best[0].value : 0;
  const secs = same.reduce((n, e) => n + e.data.sets * e.data.reps * e.data.on, 0);
  return (
    <ChartCard title="Repeaters" hint="heaviest added weight" big={lbs(top)} delta={gain > 0 ? `▲ ${gain} lbs` : undefined}>
      {edges.length > 1 && <Segmented style={{ marginTop: 10 }} value={edge} onChange={setPicked} options={edges.map(x => ({ value: x, label: `${x} mm` }))} />}
      <LineChart data={best.map(p => ({ label: shortDate(p.key), value: p.value }))} color={repeaters.color} format={v => `${Math.round(v)} lbs`} />
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>{edge} mm · {same.length} sessions · {secs} s under load</Text>
    </ChartCard>
  );
}

export const repeaters: EntryType = {
  id: 'repeaters',
  label: 'Repeaters',
  icon: 'repeat',
  color: '#00a888',
  description: 'Sets, reps, time on/off, edge, weight',
  defaults: (last?: Repeaters): Repeaters => ({
    sets: last?.sets ?? 6, reps: last?.reps ?? 6, on: last?.on ?? 7, off: last?.off ?? 3, edge: last?.edge ?? 20, weight: last?.weight ?? 0, notes: '',
  }),
  Form,
  summary: (d: Repeaters) => ({ badge: 'RP', title: 'Repeaters', subtitle: `${d.edge} mm · ${d.sets}×${d.reps} · ${d.on}s on / ${d.off}s off · ${lbs(d.weight)}` }),
  details: (d: Repeaters) => [
    ['Sets', String(d.sets)], ['Reps per set', String(d.reps)], ['Time on', `${d.on} s`], ['Time off', `${d.off} s`],
    ['Edge', `${d.edge} mm`], ['Added weight', lbs(d.weight)],
  ],
  Progress,
};
