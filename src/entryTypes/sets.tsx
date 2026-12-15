// Editable list of sets (reps or seconds), shared by strength exercises.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { Button, Card, Stepper } from '../ui';

export function SetList({ sets, onChange, unit, max = 999 }: { sets: number[]; onChange: (s: number[]) => void; unit: string; max?: number }) {
  return (
    <>
      <Card style={{ padding: 0 }}>
        {sets.map((v, i) => (
          <View key={i} style={[s.row, i === sets.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={s.no}>Set {i + 1}</Text>
            <Stepper value={v} onChange={n => onChange(sets.map((x, j) => (j === i ? n : x)))} min={0} max={max} />
            <Text style={s.unit}>{unit}</Text>
            {sets.length > 1 ? (
              <Pressable onPress={() => onChange(sets.filter((_, j) => j !== i))} hitSlop={8} accessibilityLabel={`Remove set ${i + 1}`}>
                <Ionicons name="close-circle" size={22} color={C.faint} />
              </Pressable>
            ) : <View style={{ width: 22 }} />}
          </View>
        ))}
      </Card>
      {/* A new set copies the last one, so a straight 5×5 is one tap per set. */}
      <Button kind="ghost" icon="add" title="Add set" onPress={() => onChange([...sets, sets[sets.length - 1] ?? 5])} />
    </>
  );
}

export const setsText = (sets: number[], unit: string) => `${sets.length} set${sets.length === 1 ? '' : 's'} · ${sets.join('/')} ${unit}`;
export const kg = (w: number) => (w > 0 ? `+${w} kg` : w < 0 ? `${w} kg` : 'bodyweight');

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 9, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  no: { color: C.muted, fontSize: 14, width: 48 },
  unit: { color: C.muted, fontSize: 14, width: 34 },
});
