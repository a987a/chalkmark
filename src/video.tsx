// Attach a video (record or camera roll) and play it back.
import * as ImagePicker from 'expo-image-picker';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { notify } from './dialog';
import { resolveVideo } from './store';
import { C } from './theme';
import { Button } from './ui';
import { pendingFiles, videoFile } from './webVideos';

const web = Platform.OS === 'web';

export function VideoPlayer({ video, height = 220 }: { video: string; height?: number }) {
  const [uri, setUri] = useState<string | null | undefined>(undefined); // undefined = still looking
  useEffect(() => {
    let url: string | null = null;
    resolveVideo(video).then(u => setUri((url = u)));
    return () => {
      if (web && url?.startsWith('blob:') && !pendingFiles.has(url)) URL.revokeObjectURL(url);
    };
  }, [video]);
  if (uri === undefined) return <View style={{ height, borderRadius: 16, backgroundColor: C.raised }} />;
  if (uri === null) {
    return (
      <View style={{ height: 90, borderRadius: 16, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <Text style={{ color: C.muted, textAlign: 'center' }}>This video isn't on this phone. Edit the entry to attach it again from Photos.</Text>
      </View>
    );
  }
  return <Player uri={uri} height={height} />;
}

function Player({ uri, height }: { uri: string; height: number }) {
  const player = useVideoPlayer({ uri }, p => {
    p.loop = true;
  });
  return (
    <VideoView player={player} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }}
      style={{ width: '100%', height, borderRadius: 16, backgroundColor: C.raised }} />
  );
}

async function pick(source: 'camera' | 'library'): Promise<string | undefined> {
  if (!web) {
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      notify('Permission needed', `Allow ${source === 'camera' ? 'camera' : 'photo library'} access in Settings to attach videos.`);
      return;
    }
  }
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['videos'], videoMaxDuration: 600 };
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled) return;
  const a = res.assets[0];
  if (web) {
    if (a.file) pendingFiles.set(a.uri, a.file); // kept until the entry is saved into the phone's storage
  } else if (source === 'camera') {
    // A fresh recording only exists inside the app, so also put it in Photos: it survives even if the app is removed.
    await saveToPhotos(a.uri);
  }
  return a.uri;
}

async function saveToPhotos(uri: string) {
  try {
    if ((await requestPermissionsAsync(true)).granted) await Asset.create(uri);
  } catch {
    notify('Not saved to Photos', 'The video is still attached to this climb.');
  }
}

export function VideoField({ value, onChange }: { value?: string; onChange: (v: string | undefined) => void }) {
  const choose = (src: 'camera' | 'library') =>
    pick(src).then(uri => uri && onChange(uri)).catch(e => notify('Could not attach video', String(e?.message ?? e)));
  return (
    <View style={{ gap: 10 }}>
      {value ? <VideoPlayer key={value} video={value} height={200} /> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button kind="ghost" icon="videocam" title={value ? 'Re-record' : 'Record'} onPress={() => choose('camera')} style={{ flex: 1 }} />
        <Button kind="ghost" icon="images" title="Camera roll" onPress={() => choose('library')} style={{ flex: 1 }} />
      </View>
      {value ? <Button kind="danger" icon="trash-outline" title="Remove video" onPress={() => onChange(undefined)} /> : null}
    </View>
  );
}

/** Web app: a saved video can only reach Photos through the share sheet ("Save Video"). */
export function SaveVideoButton({ video }: { video: string }) {
  // Loaded ahead: Safari only opens the share sheet straight from a tap, not after waiting on storage.
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    if (web) videoFile(video).then(setFile, () => setFile(null));
  }, [video]);
  if (!web || !file || !navigator.canShare?.({ files: [file] })) return null;
  return (
    <Button kind="ghost" icon="share-outline" title="Save video to Photos" style={{ marginTop: 10 }}
      onPress={() => navigator.share({ files: [file] }).catch(e => e?.name !== 'AbortError' && notify('Could not share video', String(e?.message ?? e)))} />
  );
}
