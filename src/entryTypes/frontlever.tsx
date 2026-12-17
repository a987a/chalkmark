// Front lever holds: a progression and the seconds held in each set.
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
};
