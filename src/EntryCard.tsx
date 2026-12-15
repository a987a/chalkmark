import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { typeOf } from './entryTypes';
import type { Entry } from './logic';
import { C, soft } from './theme';
import { Badge, Card } from './ui';

export function EntryCard({ entry }: { entry: Entry }) {
  const t = typeOf(entry.type);
  if (!t) return null; // an entry from a type that was removed from the registry
  const sum = t.summary(entry.data);
  return (
    <Card onPress={() => router.push(`/entry/${entry.id}`)}>
      <View style={s.row}>
        <View style={[s.dot, { backgroundColor: soft(t.color) }]}>
          <Text style={[s.dotText, { color: t.color }]}>{sum.badge}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={s.titleRow}>
            <Text style={s.title} numberOfLines={1}>{sum.title}</Text>
            {sum.status && <Badge status={sum.status} />}
          </View>
          <Text style={s.sub} numberOfLines={2}>{sum.subtitle}</Text>
        </View>
        {entry.data.video ? (
          <View style={s.thumb}><Ionicons name="play" size={18} color="#fff" /></View>
        ) : (
          <Ionicons name="chevron-forward" size={18} color={C.faint} />
        )}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dotText: { fontWeight: '700', fontSize: 15 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: C.text, fontSize: 16, fontWeight: '600', flexShrink: 1 },
  sub: { color: C.muted, fontSize: 13, marginTop: 3 },
  thumb: { width: 44, height: 44, borderRadius: 10, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' },
});
