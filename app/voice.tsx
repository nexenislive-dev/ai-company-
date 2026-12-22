import React,{useEffect,useRef,useState} from 'react';
import {Text,Pressable,ScrollView} from 'react-native';
import {AudioRecorder,AudioContext,AudioManager} from 'react-native-audio-api';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
function resample(samples:Float32Array,sourceRate:number,targetRate:number){if(sourceRate===targetRate)return samples;const length=Math.max(1,Math.floor(samples.length*targetRate/sourceRate));const out=new Float32Array(length);for(let i=0;i<length;i++){const pos=i*sourceRate/targetRate,left=Math.floor(pos),right=Math.min(samples.length-1,left+1),fraction=pos-left;out[i]=samples[left]*(1-fraction)+samples[right]*fraction;}return out;}
function pcm16Base64(samples:Float32Array){
 const pcm=new Int16Array(samples.length);
 for(let i=0;i<samples.length;i++){const v=Math.max(-1,Math.min(1,samples[i]));pcm[i]=v<0?v*32768:v*32767;}
 const bytes=new Uint8Array(pcm.buffer);let binary='';for(let i=0;i<bytes.length;i+=0x4000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x4000));return btoa(binary);
}
export default function Voice(){
 const [status,setStatus]=useState('Disconnected'),[transcript,setTranscript]=useState(''),[busy,setBusy]=useState(false),[voiceName,setVoiceName]=useState('Aoede');
 const socket=useRef<WebSocket|null>(null),recorder=useRef<AudioRecorder|null>(null),context=useRef<AudioContext|null>(null),queue=useRef<any>(null),ready=useRef(false),playing=useRef(false),decodeChain=useRef(Promise.resolve());
 const stop=async()=>{
  ready.current=false;
  try{recorder.current?.clearOnAudioReady();if(recorder.current?.isRecording())await recorder.current.stop();}catch{}
  try{if(socket.current&&socket.current.readyState===WebSocket.OPEN)socket.current.send(JSON.stringify({realtimeInput:{audioStreamEnd:true}}));socket.current?.close();}catch{}
  socket.current=null;
  try{queue.current?.clearBuffers();}catch{}
  try{await AudioManager.setAudioSessionActivity(false);}catch{}
  setStatus('Disconnected');setBusy(false);
 };
 useEffect(()=>()=>{void stop();},[]);
 const start=async()=>{
  setBusy(true);setTranscript('');setStatus('Requesting secure Gemini Live token...');
  try{
   const permission=await AudioManager.requestRecordingPermissions();if(permission!=='Granted')throw new Error('Microphone permission denied');
   AudioManager.setSystemOptions({ios:{category:'playAndRecord',mode:'voiceChat',options:['defaultToSpeaker']},android:{mode:'inCommunication',communicationDevice:'speaker'}});
   await AudioManager.setAudioSessionActivity(true);
   const token:any=await runCompanyAction('voice.token');if(!token.token||!token.websocket_url)throw new Error(token.error??'Gemini Live token was not issued');
   const audioContext=new AudioContext({sampleRate:24000,androidOutputProfile:'voiceCommunication'});context.current=audioContext;
   const playback=audioContext.createBufferQueueSource();playback.connect(audioContext.destination);queue.current=playback;playing.current=false;decodeChain.current=Promise.resolve();
   const audioRecorder=new AudioRecorder({androidInputPreset:'voiceCommunication',iosVoiceProcessing:true});recorder.current=audioRecorder;
   audioRecorder.onAudioReady({sampleRate:16000,bufferLength:1600,channelCount:1},({buffer,numFrames})=>{
    if(!ready.current||socket.current?.readyState!==WebSocket.OPEN)return;
    const samples=buffer.getChannelData(0).subarray(0,numFrames);
    try{socket.current.send(JSON.stringify({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:pcm16Base64(samples)}}}));}catch{}
   });
   setStatus('Connecting to Gemini Live...');
   const ws=new WebSocket(token.websocket_url+'?access_token='+encodeURIComponent(token.token));socket.current=ws;
   ws.onopen=()=>{
    ws.send(JSON.stringify({setup:{model:token.model,generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName}}}},inputAudioTranscription:{},outputAudioTranscription:{},systemInstruction:{parts:[{text:'You are AI Company Ultimate, a senior-level multilingual voice assistant and operating partner. Always reply in the same language and mix of languages the owner uses, including natural Hindi, Hinglish, and English code-switching. Speak clearly and naturally, keep spoken answers concise unless asked for detail, and help with advanced research, software engineering, debugging, architecture, media, video, voice, 3D, automation, and project execution. Ask one focused clarification only when essential. Never claim a tool action, file change, test, or deployment happened unless confirmed. If a request needs tools unavailable in this voice session, say so plainly and direct the owner to the relevant in-app workflow.'}]}}}));
   };
   ws.onmessage=(event)=>{
    try{
     const message=JSON.parse(String(event.data));
     if(message.setupComplete){ready.current=true;setStatus('Live · microphone streaming');void audioContext.resume();void audioRecorder.start().catch(error=>{setStatus(String(error));void stop();});return;}
     const content=message.serverContent;
     if(content?.interrupted){queue.current?.clearBuffers();return;}
     if(content?.inputTranscription?.text)setTranscript(v=>v+'\nYou: '+content.inputTranscription.text);
     if(content?.outputTranscription?.text)setTranscript(v=>v+'\nAI: '+content.outputTranscription.text);
     for(const part of content?.modelTurn?.parts??[]){
      const audio=part.inlineData??part.inline_data;
      if(audio?.data){
       decodeChain.current=decodeChain.current.then(async()=>{const rate=Number((audio.mimeType??audio.mime_type??'').match(/rate=(\d+)/)?.[1]??24000);const buffer=await audioContext.decodePCMInBase64(audio.data,rate,1);queue.current?.enqueueBuffer(buffer);if(!playing.current){queue.current?.start();playing.current=true;}});
      }
     }
    }catch(e){setTranscript(v=>v+'\n[Message parse error] '+String(e));}
   };
   ws.onerror=()=>{setStatus('Gemini Live connection error');};
   ws.onclose=event=>{ready.current=false;void stop().then(()=>setStatus('Disconnected · '+event.code));};
  }catch(e){setStatus(e instanceof Error?e.message:String(e));await stop();}
 };
 return <Screen><Heading>AI Company Live Voice</Heading><Muted>Real-time, interruptible two-way voice with live transcription. The assistant follows your language automatically; the long-lived Gemini key stays in Supabase secrets.</Muted><Card><Text style={styles.text}>Voice: {voiceName}</Text><Text style={styles.small}>{['Aoede','Puck','Kore','Fenrir','Leda'].map(v=><Text key={v} onPress={()=>!busy&&setVoiceName(v)} style={{color:voiceName===v?palette.accent:palette.text}}>  {v}  </Text>)}</Text><Text style={styles.text}>Status: {status}</Text><Pressable style={styles.button} onPress={busy?stop:start}><Text style={styles.buttonText}>{busy?'End live session':'Start live voice'}</Text></Pressable><Text style={styles.small}>PCM 16 kHz mono input · PCM 24 kHz output · live WebSocket</Text></Card><Card><Text style={styles.text}>Live transcript</Text><ScrollView style={{maxHeight:300}}><Text selectable style={styles.text}>{transcript||'Conversation transcript will appear here.'}</Text></ScrollView></Card></Screen>;
}