// Single-leg RDLs and pistol squats: sets of reps, assisted or not. Same form, separate entry types.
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

const legs = (id: string, label: string, badge: string, color: string): EntryType => ({
  id, label, color, icon: 'walk', description: 'Sets, reps, assisted or not',
  defaults: (last?: Legs): Legs => ({ sets: last?.sets ?? [8, 8, 8], assisted: last?.assisted ?? false, notes: '' }),
  Form,
  summary: (d: Legs) => ({ badge, title: label, subtitle: `${d.assisted ? 'Assisted' : 'Unassisted'} · ${setsText(d.sets, 'reps')}` }),
  details: (d: Legs) => [['Assistance', d.assisted ? 'Assisted' : 'Unassisted'], ['Sets', String(d.sets.length)], ['Reps', d.sets.join(' / ')]],
});

export const slrdl = legs('slrdl', 'Single-leg RDLs', 'RDL', '#d28e05');
export const pistol = legs('pistol', 'Pistol squats', 'PS', '#eb6263');
