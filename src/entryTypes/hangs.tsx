// Max hangs on an edge.
import { useState } from 'react';
import { Text } from 'react-native';
import { ChartCard, LineChart } from '../charts';
import { maxBy, shortDate, type Entry } from '../logic';
import { C } from '../theme';
import { Card, Chips, Field, Input, Label, Segmented, Stepper } from '../ui';
import { kg, SetList, setsText } from './sets';
import type { EntryType } from './index';

type Hangs = { edge: number; fingers: 2 | 3 | 4; arms: 1 | 2; weight: number; sets: number[]; notes: string }; // sets = seconds
const EDGES = [10, 15, 20, 25];
const GUIDE = [
  ['Edge', '20–25 mm'],
  ['Sets', '5–6 sets/reps'],
  ['Hang', '10 seconds, with 1–2 seconds left in reserve'],
  ['Rest', '3–5 minutes between sets'],
];
const grip = (d: Hangs) => `${d.edge} mm · ${d.fingers} fingers · ${d.arms === 1 ? 'one arm' : 'two arm'}`;

function Form({ data, set }: { data: Hangs; set: (p: Partial<Hangs>) => void }) {
  return (
    <>
      <Card style={{ marginTop: 4 }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '600', marginBottom: 6 }}>Max hang guide</Text>
        {GUIDE.map(([k, v]) => (
          <Text key={k} style={{ color: C.muted, fontSize: 14, lineHeight: 21 }}><Text style={{ color: C.text }}>{k}</Text>  {v}</Text>
        ))}
      </Card>
      <Label>Edge</Label>
      <Chips single options={EDGES.map(e => `${e} mm`)} value={[`${data.edge} mm`]} onChange={v => v[0] && set({ edge: parseInt(v[0], 10) })} />
      <Card style={{ padding: 0, marginTop: 12 }}>
        <Field label="Edge depth" last>
          <Stepper value={data.edge} onChange={edge => set({ edge })} min={3} max={60} suffix="mm" />
        </Field>
      </Card>
      <Label>Grip</Label>
      <Segmented value={data.fingers} onChange={fingers => set({ fingers })}
        options={[{ value: 2, label: '2 fingers' }, { value: 3, label: '3 fingers' }, { value: 4, label: '4 fingers' }]} />
      <Segmented style={{ marginTop: 8 }} value={data.arms} onChange={arms => set({ arms })}
        options={[{ value: 1, label: 'One arm' }, { value: 2, label: 'Two arm' }]} />
      <Card style={{ padding: 0, marginTop: 12 }}>
        <Field label="Added weight" last>
          <Stepper value={data.weight} onChange={weight => set({ weight })} step={2.5} min={-100} max={200} suffix="kg" />
        </Field>
      </Card>
      <Label>Sets · seconds</Label>
      <SetList sets={data.sets} onChange={sets => set({ sets })} unit="sec" />
      <Label>Notes</Label>
      <Input value={data.notes} onChangeText={notes => set({ notes })} placeholder="How it felt…" multiline />
    </>
  );
}

function Progress({ entries }: { entries: Entry[] }) {
  // Weight only compares on the same grip, so chart one grip at a time.
  const grips = [...new Set(entries.map(e => grip(e.data)))];
  const [picked, setPicked] = useState<string | null>(null);
  if (!grips.length) return null;
  const g = picked && grips.includes(picked) ? picked : grips[grips.length - 1];
  const same = entries.filter(e => grip(e.data) === g);
  const best = maxBy(same, e => e.date, e => (e.data.sets.some((t: number) => t > 0) ? e.data.weight : null));
  const top = best.length ? Math.max(...best.map(p => p.value)) : 0;
  const gain = best.length > 1 ? top - best[0].value : 0;
  const secs = same.reduce((n, e) => n + e.data.sets.reduce((a: number, b: number) => a + b, 0), 0);
  return (
    <ChartCard title="Max hangs" hint="heaviest added weight" big={best.length ? kg(top) : '—'} delta={gain > 0 ? `▲ ${gain} kg` : undefined}>
      {grips.length > 1 && (
        <Segmented style={{ marginTop: 10 }} value={g} onChange={setPicked} options={grips.map(x => ({ value: x, label: x.replace(' fingers', 'F').replace(' arm', '') }))} />
      )}
      {best.length ? <LineChart data={best.map(p => ({ label: shortDate(p.key), value: p.value }))} color={hangs.color} format={v => `${Math.round(v * 10) / 10} kg`} /> : null}
      <Text style={{ color: C.muted, fontSize: 13, marginTop: 6 }}>{g} · {same.length} sessions · {secs} s under load</Text>
    </ChartCard>
  );
}

export const hangs: EntryType = {
  id: 'hangs',
  label: 'Max hangs',
  icon: 'hand-left',
  color: '#9887ef',
  description: 'Edge, grip, weight and time',
  defaults: (last?: Hangs): Hangs => ({
    edge: last?.edge ?? 20, fingers: last?.fingers ?? 4, arms: last?.arms ?? 2, weight: last?.weight ?? 0, sets: last?.sets ?? [10, 10, 10], notes: '',
  }),
  Form,
  summary: (d: Hangs) => ({ badge: 'MH', title: 'Max hangs', subtitle: `${grip(d)} · ${kg(d.weight)} · ${setsText(d.sets, 's')}` }),
  details: (d: Hangs) => [
    ['Edge', `${d.edge} mm`], ['Fingers', String(d.fingers)], ['Arms', d.arms === 1 ? 'One arm' : 'Two arm'],
    ['Added weight', kg(d.weight)], ['Sets', String(d.sets.length)], ['Seconds', d.sets.join(' / ')],
  ],
  Progress,
};
