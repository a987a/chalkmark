// Details of one entry: video, all fields, notes, edit and delete.
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { confirm, notify } from '../../dialog';
import { SafeAreaView } from 'react-native-safe-area-context';
import { typeOf } from '../../entryTypes';
import { longDate } from '../../logic';
import { useStore } from '../../store';
import { C, soft } from '../../theme';
import { Badge, Button, Card, Field, Label, NavBar } from '../../ui';
import { SaveVideoButton, VideoPlayer } from '../../video';

export default function EntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { entries, remove } = useStore();
  const e = entries.find(x => x.id === id);
  const t = e && typeOf(e.type);

  if (!e || !t) {
    return (
      <SafeAreaView style={{ flex: 1, padding: 16 }}>
        <NavBar title="" left="‹ Back" onLeft={() => router.back()} />
        <Text style={{ color: C.muted }}>This entry no longer exists.</Text>
      </SafeAreaView>
    );
  }
  const sum = t.summary(e.data);
  const rows = [...t.details(e.data), ['Date', longDate(e.date)] as [string, string]];

  const del = async () => {
    const ok = await confirm(`Delete this ${t.label.toLowerCase()}?`, e.data.video ? 'Its video will be deleted too. This cannot be undone.' : 'This cannot be undone.', 'Delete', true);
    if (ok) await remove(e.id).then(() => router.back(), err => notify('Could not delete', String(err?.message ?? err)));
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <NavBar title={t.label} left="‹ Back" onLeft={() => router.back()} right="Edit" onRight={() => router.push({ pathname: '/form', params: { id: e.id } })} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 40 }}>
        {e.data.video ? (
          <>
            <VideoPlayer key={e.data.video} video={e.data.video} />
            <SaveVideoButton video={e.data.video} />
          </>
        ) : null}
        <View style={s.head}>
          <View style={[s.badge, { backgroundColor: soft(t.color) }]}><Text style={[s.badgeText, { color: t.color }]}>{sum.badge}</Text></View>
          <Text style={s.title} numberOfLines={2}>{sum.title}</Text>
          {sum.status && <Badge status={sum.status} />}
        </View>
        <Card style={{ padding: 0 }}>
          {rows.map(([k, v], i) => <Field key={k} label={k} last={i === rows.length - 1}>{v}</Field>)}
        </Card>
        {e.data.notes ? (
          <>
            <Label>Notes</Label>
            <Card><Text style={s.notes}>{e.data.notes}</Text></Card>
          </>
        ) : null}
        <Button kind="danger" icon="trash-outline" title={`Delete ${t.label.toLowerCase()}`} onPress={del} style={{ marginTop: 18 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 14, marginHorizontal: 2 },
  badge: { minWidth: 52, height: 52, paddingHorizontal: 8, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 20, fontWeight: '700' },
  title: { color: C.text, fontSize: 22, fontWeight: '700', flex: 1 },
  notes: { color: C.muted, fontSize: 15, lineHeight: 21 },
});
