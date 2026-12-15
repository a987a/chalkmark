// "Your data": what's stored, backup to Files / iCloud Drive, and restore. Restoring only adds missing entries.
import * as DocumentPicker from 'expo-document-picker';
import { File as FsFile, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { confirm, notify } from '../dialog';
import { longDate, SCHEMA, todayKey, upgrade, type Entry } from '../logic';
import { goBack } from '../nav';
import { useStore } from '../store';
import { C } from '../theme';
import { Button, Card, Field, Label, NavBar } from '../ui';

const web = Platform.OS === 'web';

async function shareFile(name: string, json: string) {
  if (web) {
    const file = new File([json], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }); // iPhone: "Save to Files"
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
    a.click();
    return;
  }
  const f = new FsFile(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  await f.write(json);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save Chalkmark backup' });
}

export default function BackupScreen() {
  const { entries, importEntries, safetyCopy } = useStore();
  const [copy, setCopy] = useState<{ savedOn: string; entries: Entry[] } | null>(null);
  useEffect(() => {
    safetyCopy().then(setCopy).catch(() => setCopy(null));
  }, [entries.length]);

  const first = entries.reduce((m, e) => (e.date < m ? e.date : m), todayKey());
  const videos = entries.filter(e => e.data.video).length;

  const exportBackup = () =>
    shareFile(`Chalkmark backup ${todayKey()}.json`, JSON.stringify({ app: 'chalkmark', version: SCHEMA, exportedAt: new Date().toISOString(), entries }, null, 1))
      .catch((e: any) => e?.name !== 'AbortError' && notify('Backup failed', e?.message ?? String(e)));

  const add = async (list: Entry[], from: string) => {
    try {
      const added = await importEntries(list);
      notify('Restore finished', added ? `Added ${added} missing ${added === 1 ? 'entry' : 'entries'} from ${from}.` : `Nothing was missing — everything in ${from} is already in your log.`);
    } catch (e: any) {
      notify('Restore failed', e?.message ?? String(e));
    }
  };

  const restoreFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: web ? 'application/json,.json' : ['application/json', 'public.json', '*/*'], copyToCacheDirectory: true });
      if (res.canceled) return;
      const a = res.assets[0];
      const text = web ? await a.file!.text() : await new FsFile(a.uri).text();
      const doc = upgrade(JSON.parse(text));
      if (await confirm(`Restore ${doc.entries.length} entries?`, 'Entries you already have are left exactly as they are. Only missing ones are added.', 'Restore')) {
        await add(doc.entries, 'the backup');
      }
    } catch (e: any) {
      notify('Could not read that file', e?.message ?? String(e));
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <NavBar title="Your data" left="‹ Back" onLeft={goBack} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 40 }}>
        <Label>Stored on this iPhone</Label>
        <Card style={{ padding: 0 }}>
          <Field label="Entries">{entries.length}</Field>
          <Field label="With video">{videos}</Field>
          <Field label="Logging since" last>{entries.length ? longDate(first) : '—'}</Field>
        </Card>
        <Text style={s.note}>
          Your log stays on this phone and is kept when the app is updated: older entries are upgraded automatically, never replaced.
          {web ? ' Removing Chalkmark from the Home Screen deletes its data, so keep a backup.' : ''}
        </Text>

        <Label>Backup</Label>
        <Button icon="share-outline" title="Export backup" onPress={exportBackup} />
        <Text style={s.note}>
          Choose "Save to Files" (or iCloud Drive). Do this now and then — it's what brings your log back if the app is removed or you get a new phone.
          {web ? ' Videos aren\'t in the file; use "Save video to Photos" on a climb to keep one.' : " Videos aren't in the file; ones you record in Chalkmark are also saved to Photos."}
        </Text>
        <Button kind="ghost" icon="download-outline" title="Restore from backup file" onPress={restoreFile} style={{ marginTop: 10 }} />

        <Label>Automatic daily copy</Label>
        <Card>
          <Text style={s.body}>
            {copy ? `From ${longDate(copy.savedOn)} · ${copy.entries.length} entries` : 'Made the first time you open the app each day.'}
          </Text>
          {copy ? <Button kind="ghost" icon="refresh" title="Bring back deleted entries" style={{ marginTop: 12 }} onPress={() => add(copy.entries, 'the daily copy')} /> : null}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  note: { color: C.muted, fontSize: 13, lineHeight: 18, marginTop: 8, marginHorizontal: 4 },
  body: { color: C.text, fontSize: 15 },
});
