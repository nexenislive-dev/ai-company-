import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CameraView, useCameraPermissions, useMicrophonePermissions, type CameraType } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Screen } from '../components/Screen';
import { palette } from '../lib/ui';
import { supabase } from '../lib/supabase';
import { askCompany, runCompanyAction } from '../lib/ai';

type MediaInput = { uri: string; name: string; mime: string; base64?: string };
const messageOf = (e: unknown) => e instanceof Error ? e.message : String(e ?? 'Unknown error');

export default function PhoneTools() {
  const camera = useRef<CameraView>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [mode, setMode] = useState<'picture' | 'video'>('picture');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Camera and media tools are idle.');
  const [error, setError] = useState('');

  const uploadAndAnalyze = async (media: MediaInput) => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Private workspace session is unavailable.');
      const safeName = media.name.replace(/[^A-Za-z0-9._-]/g, '_');
      const path = user.id + '/phone-media/' + Date.now() + '-' + safeName;
      setStatus('Saving media to your private workspace…');
      const blob = await (await fetch(media.uri)).blob();
      const { error: uploadError } = await supabase.storage.from('company-files').upload(path, blob, { contentType: media.mime, upsert: false });
      if (uploadError) throw uploadError;
      const info = await FileSystem.getInfoAsync(media.uri);
      const size = info.exists && 'size' in info ? info.size : blob.size;
      let analysis = '';
      if (media.mime.startsWith('image/') && size <= 10 * 1024 * 1024) {
        setStatus('AI Company is analyzing the image…');
        const base64 = media.base64 ?? await FileSystem.readAsStringAsync(media.uri, { encoding: FileSystem.EncodingType.Base64 });
        const result: any = await runCompanyAction('media.analyze', { filename: media.name, mime_type: media.mime, base64 });
        analysis = String(result.output ?? result.analysis ?? 'Image uploaded; no text analysis was returned.');
      } else if (media.mime.startsWith('video/') && size <= 40 * 1024 * 1024) {
        setStatus('AI Company is analyzing the video…');
        const result: any = await runCompanyAction('media.video.analyze', { storage_path: path, mime_type: media.mime });
        if (!result?.ok) throw new Error(result?.error ?? 'Video analysis failed.');
        analysis = String(result.output ?? 'Video uploaded; no analysis text was returned.');
      } else {
        analysis = 'Media securely uploaded. Automatic analysis was skipped because the file exceeds the current size limit or has an unsupported media type.';
      }
      setStatus('Sending the media and analysis to the shared AI chat…');
      const reply: any = await askCompany('Please analyze this media and help me with it. File: ' + media.name + '. Private storage path: ' + path + '. Analysis: ' + analysis, { screen: 'chat', source: 'phone_tools' });
      if (!reply?.ok || typeof reply.reply !== 'string' || !reply.reply.trim()) throw new Error(reply?.error ?? 'AI Company returned an empty reply.');
      setStatus('Done. The result is in the shared Chat tab.');
      router.replace('/');
    } catch (e) {
      setError(messageOf(e));
      setStatus('The media action did not finish.');
    } finally {
      setBusy(false);
    }
  };

  const takePhoto = async () => {
    if (!camera.current || busy) return;
    try {
      setError('');
      const photo = await camera.current.takePictureAsync({ quality: 0.82, base64: true });
      if (!photo?.uri) throw new Error('Camera did not return a photo.');
      await uploadAndAnalyze({ uri: photo.uri, name: 'camera-' + Date.now() + '.jpg', mime: 'image/jpeg', base64: photo.base64 });
    } catch (e) { setError(messageOf(e)); }
  };

  const startRecording = async () => {
    if (!camera.current || busy || recording) return;
    if (!micPermission?.granted) {
      const permission = await requestMicPermission();
      if (!permission.granted) { setError('Microphone permission is required to record video with sound.'); return; }
    }
    setError(''); setRecording(true); setStatus('Recording video. Press Stop when finished.');
    try {
      const result = await camera.current.recordAsync({ maxDuration: 120, maxFileSize: 40 * 1024 * 1024 });
      if (result?.uri) await uploadAndAnalyze({ uri: result.uri, name: 'camera-' + Date.now() + '.mp4', mime: 'video/mp4' });
    } catch (e) { setError(messageOf(e)); }
    finally { setRecording(false); }
  };

  const stopRecording = () => {
    camera.current?.stopRecording();
    setRecording(false);
  };

  const chooseFromGallery = async () => {
    try {
      setError('');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.All, allowsEditing: false, quality: 0.9, videoMaxDuration: 120 });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const mime = asset.mimeType ?? (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');
      await uploadAndAnalyze({ uri: asset.uri, name: asset.fileName ?? ('gallery-' + Date.now() + (mime.startsWith('video/') ? '.mp4' : '.jpg')), mime });
    } catch (e) { setError(messageOf(e)); }
  };

  if (!cameraPermission?.granted) {
    return <Screen style={{ flex: 1, justifyContent: 'center' }}>
      <Text style={{ color: palette.text, fontSize: 22, fontWeight: '800' }}>Phone camera tools</Text>
      <Text style={{ color: palette.muted, lineHeight: 22 }}>Camera permission is requested only when you open this tool. Photos and recordings are sent to your private AI Company workspace only after you choose an action.</Text>
      <Pressable onPress={requestCameraPermission} style={{ backgroundColor: palette.accent, padding: 14, borderRadius: 14, alignItems: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>Allow camera access</Text></Pressable>
      <Pressable onPress={() => router.back()} style={{ padding: 12, alignItems: 'center' }}><Text style={{ color: palette.accent }}>Back to chat</Text></Pressable>
      {error ? <Text style={{ color: palette.red }}>{error}</Text> : null}
    </Screen>;
  }

  return <View style={{ flex: 1, backgroundColor: palette.bg, padding: 12, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View><Text style={{ color: palette.text, fontSize: 21, fontWeight: '800' }}>Phone camera</Text><Text style={{ color: palette.muted, fontSize: 11 }}>Capture · Record · Analyze</Text></View>
      <Pressable onPress={() => router.back()}><Text style={{ color: palette.accent, fontWeight: '700' }}>Back to chat</Text></Pressable>
    </View>
    <View style={{ flex: 1, overflow: 'hidden', borderRadius: 20, backgroundColor: '#05080B' }}>
      <CameraView ref={camera} style={{ flex: 1 }} facing={facing} mode={mode} videoQuality="720p" />
      <View style={{ position: 'absolute', top: 12, left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: '#fff', backgroundColor: '#0009', padding: 8, borderRadius: 10 }}>{recording ? '● RECORDING' : mode === 'picture' ? 'PHOTO' : 'VIDEO'}</Text>
        <Pressable onPress={() => setFacing(v => v === 'back' ? 'front' : 'back')} style={{ backgroundColor: '#0009', padding: 8, borderRadius: 10 }}><Text style={{ color: '#fff' }}>Flip camera</Text></Pressable>
      </View>
    </View>
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable disabled={busy || recording} onPress={() => setMode('picture')} style={{ flex: 1, padding: 11, borderRadius: 12, backgroundColor: mode === 'picture' ? palette.accent : palette.panel }}><Text style={{ color: '#fff', textAlign: 'center', fontWeight: '700' }}>Photo</Text></Pressable>
      <Pressable disabled={busy || recording} onPress={() => setMode('video')} style={{ flex: 1, padding: 11, borderRadius: 12, backgroundColor: mode === 'video' ? palette.accent : palette.panel }}><Text style={{ color: '#fff', textAlign: 'center', fontWeight: '700' }}>Video</Text></Pressable>
      <Pressable disabled={busy} onPress={chooseFromGallery} style={{ flex: 1, padding: 11, borderRadius: 12, backgroundColor: palette.panel }}><Text style={{ color: palette.text, textAlign: 'center', fontWeight: '700' }}>Gallery</Text></Pressable>
    </View>
    <Pressable disabled={busy} onPress={mode === 'picture' ? takePhoto : recording ? stopRecording : startRecording} style={{ padding: 15, borderRadius: 16, alignItems: 'center', backgroundColor: recording ? palette.red : palette.accent, opacity: busy ? 0.55 : 1 }}>
      <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{busy ? 'Working…' : mode === 'picture' ? 'Take photo and analyze' : recording ? 'Stop recording' : 'Start video recording'}</Text>
    </Pressable>
    {busy ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}><ActivityIndicator color={palette.accent}/><Text style={{ color: palette.muted, fontSize: 12 }}>{status}</Text></View> : <Text style={{ color: palette.muted, fontSize: 11, textAlign: 'center' }}>{status}</Text>}
    {error ? <Text style={{ color: palette.red, fontSize: 12 }}>{error}</Text> : null}
    <Text style={{ color: palette.muted, fontSize: 10, textAlign: 'center' }}>Recording is visible and starts only after you tap Start. Max video: 2 minutes / 40 MB.</Text>
  </View>;
}
