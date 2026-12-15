import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EntryCard } from '../../EntryCard';
import { TYPES } from '../../entryTypes';
import { addDays, longDate, parseDay, todayKey, vLabel, weekOf } from '../../logic';
import { useStore } from '../../store';
import { C, soft } from '../../theme';
import { Empty, Title } from '../../ui';

export default function LogScreen() {
  const { entries } = useStore();
  const [day, setDay] = useState(todayKey());
  const [adding, setAdding] = useState(false);
  const today = todayKey();
  const monday = weekOf(day);
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const logged = new Set(entries.map(e => e.date));
  const list = entries.filter(e => e.date === day).sort((a, b) => a.createdAt - b.createdAt);
  const climbs = list.filter(e => e.type === 'climb');
  const sends = climbs.filter(e => e.data.sent);

  const add = (type: string) => {
    setAdding(false);
    router.push({ pathname: '/form', params: { type, date: day } });
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.page}>
        <View style={s.topRow}>
          <Pressable onPress={() => router.push('/backup')} hitSlop={10} accessibilityLabel="Your data and backup">
            <Ionicons name="shield-checkmark-outline" size={22} color={C.accent} />
          </Pressable>
          {day !== today ? (
            <Pressable onPress={() => setDay(today)} hitSlop={10}><Text style={s.link}>Today</Text></Pressable>
          ) : <View />}
        </View>
        <Title>{day === today ? 'Today' : longDate(day)}</Title>

        <View style={s.strip}>
          <Pressable onPress={() => setDay(addDays(day, -7))} hitSlop={8} accessibilityLabel="Previous week"><Ionicons name="chevron-back" size={20} color={C.muted} /></Pressable>
          {week.map(d => {
            const on = d === day;
            return (
              <Pressable key={d} onPress={() => setDay(d)} style={[s.day, on && { backgroundColor: C.accent }]} accessibilityLabel={longDate(d)}>
                <Text style={[s.dow, on && { color: '#fff' }]}>{'SMTWTFS'[parseDay(d).getDay()]}</Text>
                <Text style={[s.dnum, on && { color: '#fff' }, d === today && !on && { color: C.accent }]}>{parseDay(d).getDate()}</Text>
                <View style={[s.pip, { backgroundColor: logged.has(d) ? (on ? '#fff' : C.accent) : 'transparent' }]} />
              </Pressable>
            );
          })}
          <Pressable onPress={() => setDay(addDays(day, 7))} hitSlop={8} accessibilityLabel="Next week"><Ionicons name="chevron-forward" size={20} color={C.muted} /></Pressable>
        </View>

        {climbs.length > 0 && (
          <View style={s.stats}>
            <Stat n={String(climbs.length)} k={climbs.length === 1 ? 'climb' : 'climbs'} />
            <Stat n={sends.length ? vLabel(Math.max(...sends.map(e => e.data.grade))) : '—'} k="top send" />
            <Stat n={`${sends.length}/${climbs.length}`} k="sent" />
          </View>
        )}

        {list.length ? list.map(e => <EntryCard key={e.id} entry={e} />) : <Empty icon="add-circle-outline" text={`Nothing logged for ${day === today ? 'today' : longDate(day)}. Tap + to add a climb or exercise.`} />}
      </ScrollView>

      <Pressable style={({ pressed }) => [s.fab, pressed && { opacity: 0.8 }]} onPress={() => setAdding(true)} accessibilityLabel="Add entry">
        <Ionicons name="add" size={32} color="#fff" />
      </Pressable>

      <Modal visible={adding} transparent animationType="slide" onRequestClose={() => setAdding(false)}>
        <Pressable style={s.backdrop} onPress={() => setAdding(false)} />
        <View style={s.sheet}>
          <View style={s.grab} />
          <Text style={s.sheetTitle}>Add to {longDate(day)}</Text>
          {TYPES.map(t => (
            <Pressable key={t.id} onPress={() => add(t.id)} style={({ pressed }) => [s.pick, pressed && { opacity: 0.7 }]}>
              <View style={[s.pickIcon, { backgroundColor: soft(t.color) }]}><Ionicons name={t.icon} size={20} color={t.color} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.pickTitle}>{t.label}</Text>
                <Text style={s.pickSub}>{t.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={C.faint} />
            </Pressable>
          ))}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const Stat = ({ n, k }: { n: string; k: string }) => (
  <View style={s.stat}>
    <Text style={s.statN}>{n}</Text>
    <Text style={s.statK}>{k}</Text>
  </View>
);

const s = StyleSheet.create({
  page: { padding: 16, paddingBottom: 120 },
  topRow: { height: 28, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { color: C.accent, fontSize: 17 },
  strip: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 2 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12 },
  dow: { color: C.muted, fontSize: 12 },
  dnum: { color: C.text, fontSize: 17, fontWeight: '600', marginTop: 2 },
  pip: { width: 5, height: 5, borderRadius: 3, marginTop: 4 },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: C.surface, borderRadius: 14, padding: 12 },
  statN: { color: C.text, fontSize: 24, fontWeight: '700' },
  statK: { color: C.muted, fontSize: 12, marginTop: 2 },
  fab: { position: 'absolute', right: 20, bottom: 24, width: 60, height: 60, borderRadius: 30, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center',
    shadowColor: C.accent, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { backgroundColor: C.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 40 },
  grab: { width: 36, height: 5, borderRadius: 3, backgroundColor: '#444', alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { color: C.text, fontSize: 20, fontWeight: '700', marginBottom: 14, marginHorizontal: 4 },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, backgroundColor: C.raised, borderRadius: 14, marginBottom: 10 },
  pickIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pickTitle: { color: C.text, fontSize: 16, fontWeight: '600' },
  pickSub: { color: C.muted, fontSize: 13, marginTop: 2 },
});
