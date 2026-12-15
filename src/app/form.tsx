// Add or edit any entry. The fields come from the entry type's own Form.
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { confirm, notify } from '../dialog';
import { typeOf } from '../entryTypes';
import { addDays, longDate, todayKey } from '../logic';
import { newId, useStore } from '../store';
import { C } from '../theme';
import { Card, Field, NavBar, RoundButton } from '../ui';

export default function FormScreen() {
  const p = useLocalSearchParams<{ type?: string; date?: string; id?: string }>();
  const { entries, save } = useStore();
  const existing = p.id ? entries.find(e => e.id === p.id) : undefined;
  const t = typeOf(existing?.type ?? p.type ?? '');
  const last = [...entries].reverse().find(e => e.type === t?.id);

  const [date, setDate] = useState(existing?.date ?? p.date ?? todayKey());
  const [data, setData] = useState(() => existing?.data ?? t?.defaults(last?.data));
  const start = useRef(JSON.stringify({ date, data }));
  const [saving, setSaving] = useState(false);

  if (!t || !data) return <Text style={{ color: C.text, padding: 20 }}>Unknown entry type.</Text>;

  const cancel = () => {
    if (JSON.stringify({ date, data }) === start.current) return router.back();
    confirm('Discard changes?', undefined, 'Discard', true).then(ok => ok && router.back());
  };

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await save({ id: existing?.id ?? newId(), type: t.id, date, createdAt: existing?.createdAt ?? Date.now(), data });
      router.back();
    } catch (e) {
      setSaving(false);
      notify('Could not save', String((e as any)?.message ?? e));
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <NavBar title={existing ? `Edit ${t.label.toLowerCase()}` : t.label} left="Cancel" onLeft={cancel} right={saving ? 'Saving…' : 'Save'} onRight={submit} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 60 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <Card style={{ padding: 0 }}>
          <Field label="Date" last>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <RoundButton icon="chevron-back" onPress={() => setDate(addDays(date, -1))} label="Previous day" />
              <Text style={{ color: C.text, fontSize: 15, minWidth: 96, textAlign: 'center' }}>{date === todayKey() ? 'Today' : longDate(date)}</Text>
              <RoundButton icon="chevron-forward" onPress={() => setDate(addDays(date, 1))} label="Next day" />
            </View>
          </Field>
        </Card>
        <t.Form data={data} set={patch => setData((d: any) => ({ ...d, ...patch }))} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
