import React from 'react';
import { Image, Linking, Text, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { palette } from '../lib/ui';

const inlineToken = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|https?:\/\/[^\s)]+)/g;

function InlineVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, instance => { instance.loop = false; });
  return <VideoView player={player} nativeControls contentFit="contain" style={{ width: '100%', height: 230, borderRadius: 12, backgroundColor: '#000' }} />;
}

function Inline({ text }: { text: string }) {
  const parts = text.split(inlineToken).filter(Boolean);
  return <View style={{ gap: 6 }}>
    {parts.map((part, index) => {
      const cleanUrl = part.replace(/[.,!?]+$/, '');
      if (/^https?:\/\//.test(part) && /\.(?:mp4|m4v|mov|webm)(?:\?|$)/i.test(cleanUrl)) {
        return <InlineVideo key={index} uri={cleanUrl} />;
      }
      if (/^https?:\/\//.test(part) && /\.(?:png|jpe?g|webp|gif)(?:\?|$)/i.test(cleanUrl)) {
        return <Image key={index} source={{ uri: cleanUrl }} style={{ width: '100%', height: 220, borderRadius: 12, backgroundColor: palette.panel2 }} resizeMode="contain" />;
      }
      if (part.startsWith('**') && part.endsWith('**')) return <Text key={index} style={{ color: palette.text, fontSize: 15, lineHeight: 23, fontWeight: '800' }}>{part.slice(2, -2)}</Text>;
      if (part.startsWith('`') && part.endsWith('`')) return <Text key={index} style={{ color: palette.accent, fontFamily: 'monospace', fontSize: 14 }}>{part.slice(1, -1)}</Text>;
      if (part.startsWith('*') && part.endsWith('*')) return <Text key={index} style={{ color: palette.text, fontSize: 15, fontStyle: 'italic' }}>{part.slice(1, -1)}</Text>;
      if (/^https?:\/\//.test(part)) return <Text key={index} style={{ color: palette.accent, fontSize: 14, textDecorationLine: 'underline' }} onPress={() => { void Linking.openURL(cleanUrl); }}>{part}</Text>;
      return <Text key={index} style={{ color: palette.text, fontSize: 15, lineHeight: 23 }}>{part}</Text>;
    })}
  </View>;
}

export function ChatMarkdown({ content }: { content: string }) {
  const lines = String(content ?? '').replace(/\r/g, '').split('\n');
  const blocks: React.ReactNode[] = [];
  let code: string[] = [];
  let inCode = false;
  let codeLanguage = '';
  let paragraph: string[] = [];
  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(<View key={'p' + blocks.length} style={{ marginBottom: 5 }}><Inline text={paragraph.join('\n')} /></View>);
    paragraph = [];
  };
  lines.forEach((line, index) => {
    const fence = line.match(/^\s*```\s*([\w+-]*)/);
    if (fence) {
      if (!inCode) { flushParagraph(); inCode = true; code = []; codeLanguage = fence[1] || 'code'; }
      else {
        blocks.push(<View key={'code' + index} style={{ backgroundColor: '#101820', borderColor: palette.line, borderWidth: 1, borderRadius: 12, padding: 12, marginVertical: 6 }}>
          <Text style={{ color: palette.accent, fontSize: 10, fontWeight: '800', marginBottom: 7 }}>{codeLanguage.toUpperCase()}</Text>
          <Text selectable style={{ color: '#E6EDF3', fontFamily: 'monospace', fontSize: 12, lineHeight: 19 }}>{code.join('\n')}</Text>
        </View>);
        inCode = false; code = [];
      }
      return;
    }
    if (inCode) { code.push(line); return; }
    if (!line.trim()) { flushParagraph(); return; }
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    if (heading) {
      flushParagraph();
      blocks.push(<Text key={'h' + index} style={{ color: palette.text, fontSize: heading[0].startsWith('# ') ? 19 : 16, fontWeight: '800', marginTop: 7, marginBottom: 3 }}>{heading[1]}</Text>);
      return;
    }
    const bullet = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (bullet || ordered) {
      flushParagraph();
      blocks.push(<View key={'li' + index} style={{ flexDirection: 'row', gap: 8, paddingLeft: 3, marginVertical: 2 }}>
        <Text style={{ color: palette.accent, fontSize: 15 }}>{ordered ? '•' : '•'}</Text>
        <View style={{ flex: 1 }}><Inline text={(bullet || ordered)![1]} /></View>
      </View>);
      return;
    }
    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      blocks.push(<View key={'q' + index} style={{ borderLeftWidth: 3, borderLeftColor: palette.accent, paddingLeft: 10, marginVertical: 3 }}><Inline text={quote[1]} /></View>);
      return;
    }
    paragraph.push(line);
  });
  if (inCode) blocks.push(<View key="code-open" style={{ backgroundColor: '#101820', borderRadius: 12, padding: 12 }}><Text selectable style={{ color: '#E6EDF3', fontFamily: 'monospace', fontSize: 12, lineHeight: 19 }}>{code.join('\n')}</Text></View>);
  flushParagraph();
  return <View style={{ gap: 2 }}>{blocks}</View>;
}
