import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EntryCard } from '../../EntryCard';
import { typeOf } from '../../entryTypes';
import { dayKey, longDate, monthTitle, todayKey } from '../../logic';
import { useStore } from '../../store';
import { C } from '../../theme';
import { Card, Empty, Label, RoundButton, Title } from '../../ui';

export default function HistoryScreen() {
  const { entries } = useStore();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [day, setDay] = useState(todayKey());

  const shift = (n: number) => setYm(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }));
  const first = new Date(ym.y, ym.m, 1);
  const cells: (string | null)[] = Array(first.getDay()).fill(null);
  const daysIn = new Date(ym.y, ym.m + 1, 0).getDate();
  for (let d = 1; d <= daysIn; d++) cells.push(dayKey(new Date(ym.y, ym.m, d)));

  const typesOn = new Map<string, Set<string>>();
  for (const e of entries) {
    if (!typesOn.has(e.date)) typesOn.set(e.date, new Set());
    typesOn.get(e.date)!.add(e.type);
  }
  const list = entries.filter(e => e.date === day).sort((a, b) => a.createdAt - b.createdAt);
  const today = todayKey();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ height: 28 }} />
        <Title>History</Title>
        <Card>
          <View style={s.monthRow}>
            <RoundButton icon="chevron-back" onPress={() => shift(-1)} label="Previous month" />
            <Text style={s.month}>{monthTitle(ym.y, ym.m)}</Text>
            <RoundButton icon="chevron-forward" onPress={() => shift(1)} label="Next month" />
          </View>
          <View style={s.grid}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={[s.cell, s.dow]}>{d}</Text>)}
            {cells.map((k, i) =>
              k ? (
                <Pressable key={k} onPress={() => setDay(k)} style={[s.cell, s.dayCell, k === day && { backgroundColor: C.accent }]} accessibilityLabel={longDate(k)}>
                  <Text style={[s.num, k === today && k !== day && { color: C.accent }, k === day && { color: '#fff', fontWeight: '700' }]}>{Number(k.slice(8))}</Text>
                  <View style={s.dots}>
                    {[...(typesOn.get(k) ?? [])].map(t => (
                      <View key={t} style={[s.dot, { backgroundColor: k === day ? '#fff' : typeOf(t)?.color ?? C.muted }]} />
                    ))}
                  </View>
                </Pressable>
              ) : <View key={'b' + i} style={s.cell} />,
            )}
          </View>
        </Card>
        <Label>{longDate(day)} · {list.length} {list.length === 1 ? 'entry' : 'entries'}</Label>
        {list.length ? list.map(e => <EntryCard key={e.id} entry={e} />) : <Empty icon="calendar-outline" text="Nothing logged on this day." />}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  month: { color: C.text, fontSize: 17, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center' },
  dow: { color: C.muted, fontSize: 11, paddingBottom: 6, textAlign: 'center' },
  dayCell: { height: 44, justifyContent: 'center', borderRadius: 10 },
  num: { color: C.text, fontSize: 15 },
  dots: { flexDirection: 'row', gap: 2, height: 5, marginTop: 3 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
