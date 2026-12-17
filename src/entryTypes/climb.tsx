import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChartCard, HBars, Legend, LineChart } from '../charts';
import { countTags, FONT, fontLabel, maxBy, shortDate, vLabel, weekOf } from '../logic';
import { C } from '../theme';
import { Card, Chips, Empty, Field, Input, Label, Segmented, Stepper } from '../ui';
import { VideoField } from '../video';
import type { EntryType } from './index';

const WALLS = ['Slab', 'Vertical', 'Overhang', 'Board'] as const;
const BOARDS = ['Kilter', 'Tension', 'Moon'] as const;
const GYMS = ['Hangar 18 South Bay', 'Hangar 18 Orange', 'Hangar 18 Rancho', 'Class 5', 'Long Beach Rising'];
const CRAGS = ['Tramway', 'Stoney Point', 'Joshua Tree', 'Malibu'];
const STYLES = ['Coordination', 'Balance/Technique', 'Power'];
const HOLDS = ['Crimp', 'Sloper', 'Sidepull', 'Compression', 'Jug', 'Pinch'];
export const HOLD_COLORS: [string, string][] = [
  ['Red', '#e5484d'], ['Orange', '#f76b15'], ['Yellow', '#ffd60a'], ['Green', '#30a46c'], ['Blue', '#0090ff'], ['Purple', '#8e4ec6'],
  ['Pink', '#ff8dc7'], ['Black', '#111111'], ['White', '#f5f5f5'], ['Grey', '#8b8d98'], ['Brown', '#8d5a3b'],
];

type Climb = {
  setting: 'Indoor' | 'Outdoor';
  gym?: string; // indoor only
  crag?: string; // outdoor location
  wall: (typeof WALLS)[number];
  styles: string[];
  grade: number; // V grade
  attempts: number;
  sent: boolean;
  holdColor?: string; // gym climbs only
  holds: string[]; // gym climbs only
  board?: (typeof BOARDS)[number]; // board climbs only
  name?: string;
  angle?: number;
  video?: string;
  notes: string;
};
const isBoard = (d: Climb) => d.wall === 'Board';
const outdoor = (d: Climb) => d.setting === 'Outdoor';
const place = (d: Climb) => (outdoor(d) ? d.crag : d.gym);

function GradePicker({ value, onChange }: { value: number; onChange: (g: number) => void }) {
  const ref = useRef<any>(null); // RN's ScrollView instance type isn't exported
  useEffect(() => {
    ref.current?.scrollTo({ x: Math.max(0, value * 72 - 120), animated: false });
  }, []);
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {FONT.map((_, g) => {
        const on = g === value;
        return (
          <Pressable key={g} onPress={() => onChange(g)} style={[s.grade, on && s.gradeOn]} accessibilityLabel={`${vLabel(g)}, Font ${fontLabel(g)}`}>
            <Text style={s.gradeV}>{vLabel(g)}</Text>
            <Text style={[s.gradeF, on && { color: C.accentText }]}>{fontLabel(g)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Swatches({ value, onChange }: { value?: string; onChange: (v?: string) => void }) {
  return (
    <View style={s.swatches}>
      {HOLD_COLORS.map(([name, hex]) => {
        const on = value === name;
        return (
          <Pressable key={name} onPress={() => onChange(on ? undefined : name)} accessibilityLabel={name} accessibilityState={{ selected: on }}
            style={[s.swatchRing, on && { borderColor: C.accent }]}>
            <View style={[s.swatch, { backgroundColor: hex }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

function Form({ data, set }: { data: Climb; set: (p: Partial<Climb>) => void }) {
  return (
    <>
      <Segmented options={[{ value: 'Indoor', label: 'Indoor' }, { value: 'Outdoor', label: 'Outdoor' }]} value={data.setting}
        onChange={setting => set(setting === 'Outdoor' && isBoard(data) ? { setting, wall: 'Overhang' } : { setting })} />
      <Label>{outdoor(data) ? 'Location' : 'Gym'}</Label>
      {outdoor(data) ? (
        <Chips single options={CRAGS} value={data.crag ? [data.crag] : []} onChange={v => set({ crag: v[0] })} />
      ) : (
        <Chips single options={GYMS} value={data.gym ? [data.gym] : []} onChange={v => set({ gym: v[0] })} />
      )}

      <Label>Wall</Label>
      {/* No boards outside */}
      <Segmented options={WALLS.filter(w => !outdoor(data) || w !== 'Board').map(w => ({ value: w, label: w }))} value={data.wall} onChange={wall => set({ wall })} />

      {isBoard(data) ? (
        <>
          <Label>Board</Label>
          <Segmented options={BOARDS.map(b => ({ value: b, label: b }))} value={data.board ?? 'Kilter'} onChange={board => set({ board })} />
          <Card style={{ padding: 0, marginTop: 12 }}>
            <Field label="Climb name">
              <Input value={data.name ?? ''} onChangeText={name => set({ name })} placeholder="e.g. Swooped"
                style={{ flex: 1, marginLeft: 16, textAlign: 'right', backgroundColor: 'transparent', paddingHorizontal: 0 }} />
            </Field>
            <Field label="Angle" last>
              <Stepper value={data.angle ?? 40} onChange={angle => set({ angle })} step={5} max={70} suffix="°" />
            </Field>
          </Card>
        </>
      ) : (
        <>
          {outdoor(data) ? null : (
            <>
              <Label>Hold colour{data.holdColor ? ` · ${data.holdColor}` : ''}</Label>
              <Swatches value={data.holdColor} onChange={holdColor => set({ holdColor })} />
            </>
          )}
          <Label>Holds</Label>
          <Chips options={HOLDS} value={data.holds} onChange={holds => set({ holds })} />
        </>
      )}

      <Label>Style</Label>
      <Chips options={STYLES} value={data.styles} onChange={styles => set({ styles })} />

      <Label>Grade · {vLabel(data.grade)} ({fontLabel(data.grade)})</Label>
      <GradePicker value={data.grade} onChange={grade => set({ grade })} />

      <Label>Result</Label>
      <Card style={{ padding: 0 }}>
        <Field label="Attempts">
          <Stepper value={data.attempts} onChange={attempts => set({ attempts })} min={1} />
        </Field>
        <Field label="Outcome" last>
          <Segmented style={{ width: 190 }} value={data.sent ? 1 : 0} onChange={v => set({ sent: v === 1 })}
            options={[{ value: 1, label: '✓ Sent', color: C.sentText }, { value: 0, label: 'Not sent', color: C.project }]} />
        </Field>
      </Card>

      <Label>Video (optional)</Label>
      <VideoField value={data.video} onChange={video => set({ video })} />

      <Label>Notes</Label>
      <Input value={data.notes} onChangeText={notes => set({ notes })} placeholder="Beta, conditions, how it felt…" multiline />
    </>
  );
}

const attemptsText = (d: Climb) => (d.sent && d.attempts === 1 ? 'flash' : `${d.attempts} attempt${d.attempts === 1 ? '' : 's'}`);

function Progress({ entries }: { entries: { date: string; data: Climb }[] }) {
  if (!entries.length) return <Card><Empty icon="trending-up" text="Log some climbs to see your grade progress here." /></Card>;
  const all = entries as any[];
  const sends = all.filter(e => e.data.sent);
  const weekly = maxBy(all, e => weekOf(e.date), e => (e.data.sent ? e.data.grade : null));
  const top = sends.length ? Math.max(...sends.map(e => e.data.grade)) : null;
  const firstTop = weekly.length > 1 ? weekly[0].value : null;

  const grades = [...new Set(all.map(e => e.data.grade as number))].sort((a, b) => b - a);
  const pyramid = grades.map(g => ({
    label: vLabel(g),
    value: sends.filter(e => e.data.grade === g).length,
    value2: all.filter(e => e.data.grade === g && !e.data.sent).length,
  }));
  const attempts = all.reduce((n, e) => n + e.data.attempts, 0);
  const flashes = sends.filter(e => e.data.attempts === 1).length;
  const bars = (pts: { key: string; value: number }[]) => pts.map(p => ({ label: p.key, value: p.value }));
  const byWall = bars(countTags(sends, e => e.data.wall));
  const byStyle = bars(countTags(sends, e => e.data.styles));
  const byHold = bars(countTags(sends.filter(e => !isBoard(e.data)), e => e.data.holds));

  return (
    <>
      <ChartCard title="Hardest send" hint="per week" big={top != null ? `${vLabel(top)} · ${fontLabel(top)}` : 'No sends yet'}
        delta={top != null && firstTop != null && top > firstTop ? `▲ ${top - firstTop} grade${top - firstTop > 1 ? 's' : ''}` : undefined}>
        {weekly.length ? <LineChart data={weekly.map(p => ({ label: shortDate(p.key), value: p.value }))} color={C.accent} format={v => vLabel(Math.round(v))} /> : null}
      </ChartCard>
      <ChartCard title="Grade pyramid" hint="sent vs. not sent">
        <HBars rows={pyramid} colors={[C.sent, C.project]} labelWidth={36} format={r => `${r.value} sent, ${r.value2} not sent`} />
        <Legend items={[['Sent', C.sent], ['Not sent', C.project]]} />
      </ChartCard>
      <ChartCard title="Send rate" hint="sends ÷ climbs logged" big={`${Math.round((sends.length / all.length) * 100)}%`}>
        <Text style={{ color: C.muted, fontSize: 13 }}>
          {sends.length} sent of {all.length} climbs · {attempts} attempts · {flashes} flash{flashes === 1 ? '' : 'es'}
        </Text>
      </ChartCard>
      {byWall.length > 0 && <ChartCard title="Sends by wall" hint="count"><HBars rows={byWall} colors={[C.accent]} /></ChartCard>}
      {byStyle.length > 0 && <ChartCard title="Sends by style" hint="count"><HBars rows={byStyle} colors={[C.accent]} labelWidth={130} /></ChartCard>}
      {byHold.length > 0 && <ChartCard title="Sends by hold type" hint="gym climbs"><HBars rows={byHold} colors={[C.accent]} /></ChartCard>}
    </>
  );
}

export const climb: EntryType = {
  id: 'climb',
  label: 'Climb',
  icon: 'triangle',
  color: C.accent,
  description: 'Boulder or board problem, sent or not',
  // Keep the wall and board setup from the last climb: you usually log several in a row.
  // gym/crag have no default: older climbs (logged before places existed) stay without one instead of getting a made-up gym.
  defaults: (last?: Climb): Climb => ({
    setting: last?.setting ?? 'Indoor', gym: last?.gym, crag: last?.crag,
    wall: last?.wall ?? 'Overhang', board: last?.board ?? 'Kilter', angle: last?.angle ?? 40,
    styles: [], holds: [], grade: last?.grade ?? 4, attempts: 1, sent: true, notes: '',
  }),
  Form,
  summary: (d: Climb) => {
    const where = isBoard(d) ? `${d.board} · ${d.angle}°` : d.wall;
    const bits = [place(d), ...(isBoard(d) ? [d.name && `“${d.name}”`, ...d.styles] : [!outdoor(d) && d.holdColor, ...d.holds, ...d.styles])];
    return { badge: vLabel(d.grade), title: where, subtitle: [...bits.filter(Boolean), attemptsText(d)].join(' · '), status: d.sent ? 'sent' : 'project' };
  },
  details: (d: Climb) =>
    [
      ['Grade', `${vLabel(d.grade)} · Font ${fontLabel(d.grade)}`],
      ['Setting', d.setting],
      [outdoor(d) ? 'Location' : 'Gym', place(d) ?? '—'],
      ['Wall', d.wall],
      ...(isBoard(d)
        ? [['Board', d.board ?? ''], ['Climb name', d.name || '—'], ['Angle', `${d.angle}°`]]
        : [...(outdoor(d) ? [] : [['Hold colour', d.holdColor ?? '—']]), ['Holds', d.holds.join(', ') || '—']]),
      ['Style', d.styles.join(', ') || '—'],
      ['Attempts', String(d.attempts)],
      ['Result', d.sent ? (d.attempts === 1 ? 'Flash' : 'Sent') : 'Not sent'],
    ] as [string, string][],
  Progress: Progress as any,
};

const s = StyleSheet.create({
  grade: { width: 64, paddingVertical: 8, borderRadius: 12, backgroundColor: C.raised, alignItems: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  gradeOn: { backgroundColor: C.accentSoft, borderColor: C.accent },
  gradeV: { color: C.text, fontSize: 18, fontWeight: '700' },
  gradeF: { color: C.muted, fontSize: 11, marginTop: 1 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  swatchRing: { padding: 3, borderRadius: 22, borderWidth: 2, borderColor: 'transparent' },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)' },
});
