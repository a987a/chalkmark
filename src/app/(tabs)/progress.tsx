import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChartCard, VBars } from '../../charts';
import { TYPES } from '../../entryTypes';
import { daysPerWeek, inRange, rangeStart, shortDate, todayKey, type Range } from '../../logic';
import { useStore } from '../../store';
import { C } from '../../theme';
import { Card, Empty, Segmented, Title } from '../../ui';

export default function ProgressScreen() {
  const { entries } = useStore();
  const [range, setRange] = useState<Range>('3M');
  const today = todayKey();
  const shown = inRange(entries, range, today);
  const weeks = daysPerWeek(shown, rangeStart(range, today), today);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <View style={{ height: 28 }} />
        <Title>Progress</Title>
        <Segmented style={{ marginBottom: 12 }} value={range} onChange={setRange}
          options={(['4W', '3M', '1Y', 'All'] as Range[]).map(r => ({ value: r, label: r }))} />
        {shown.length === 0 ? (
          <Card><Empty icon="trending-up" text="Nothing logged in this time range yet. Your charts appear here as you log." /></Card>
        ) : (
          <>
            {/* Each entry type draws its own charts, so new exercise types appear here automatically. */}
            {TYPES.map(t => t.Progress && <t.Progress key={t.id} entries={shown.filter(e => e.type === t.id)} />)}
            <ChartCard title="Training days" hint="per week">
              <VBars data={weeks.map(w => ({ label: `Week of ${shortDate(w.key)}`, value: w.value }))} color={C.accent} format={v => `${v} day${v === 1 ? '' : 's'}`} />
            </ChartCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
