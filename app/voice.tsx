import React,{useEffect,useRef,useState} from 'react';
import * as ImagePicker from 'expo-image-picker';
import {supabase} from '../lib/supabase';
import {Text,Pressable,ScrollView,NativeModules,Platform,View,Alert,Linking} from 'react-native';
import {AudioRecorder,AudioContext,AudioManager} from 'react-native-audio-api';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
import {RTCPeerConnection,RTCSessionDescription,mediaDevices} from 'react-native-webrtc';
import {termuxListFiles,termuxReadFile,termuxWriteFile,termuxRun} from '../lib/termuxBridge';
async function runBrowserResearch(target:string){
 const started:any=await runCompanyAction('tools.browser.start',{url:target});
 if(!started?.ok||!started.job_id)throw new Error(started?.error??'Isolated browser job could not be started');
 let completed:any=null;
 for(let attempt=0;attempt<24;attempt++){
  await new Promise(resolve=>setTimeout(resolve,10000));
  const status:any=await runCompanyAction('tools.browser.status',{job_id:started.job_id});
  if(status?.status==='completed'){completed=status;break;}
  if(status?.ok===false||status?.status==='failed')throw new Error(status?.error??'Isolated browser research failed');
 }
 if(!completed)throw new Error('Browser job is still running. Job ID: '+started.job_id+'. Ask the team to check this job status.');
 const report=completed.report??{};
 const summary=JSON.stringify({target:report.final_url??report.requested_url,title:report.title,description:report.description,http_status:report.http_status,headings:report.headings,security_headers:report.security_headers,passive_security_findings:report.passive_security_findings,forms:report.forms,links:(report.links??[]).slice(0,60),text:String(report.text??'').slice(0,18000),limitations:report.limitations,report_url:completed.report_url});
 const shared:any=await runCompanyAction('chat',{message:'The owner requested browser-based passive research/review of '+target+'. The isolated Chromium browser completed. Analyze these observed results, distinguish evidence from hypotheses, and report practical next steps. Do not claim authenticated testing or exploitation. Browser report: '+summary});
 return {job_id:started.job_id,report_url:completed.report_url,shared_reply:shared?.reply??'Browser report completed and saved.'};
}
async function executeVoiceTool(name:string,args:any){
 let result:any;
 switch(name){
  case 'select_gallery_media': {
   const picked=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images','videos'] as any,allowsMultipleSelection:false,quality:0.8,base64:true});
   if(picked.canceled||!picked.assets?.[0])return 'The owner cancelled the gallery picker; no media was accessed.';
   const asset=picked.assets[0],mime=asset.mimeType??(asset.type==='video'?'video/mp4':'image/jpeg');
   const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error('Private workspace session is unavailable.');
   const name=(asset.fileName??('gallery-'+Date.now()+(mime.startsWith('video/')?'.mp4':'.jpg'))).replace(/[^A-Za-z0-9._-]/g,'_');
   const path=user.id+'/phone-media/'+Date.now()+'-'+name;
   const blob=await (await fetch(asset.uri)).blob();
   const {error:uploadError}=await supabase.storage.from('company-files').upload(path,blob,{contentType:mime,upsert:false});
   if(uploadError)throw uploadError;
   let analysis='Media saved to private Supabase Storage.';
   if(mime.startsWith('image/')){
    if(!asset.base64||blob.size>10*1024*1024)analysis+=' Image is larger than the current vision-analysis limit; it is ready in private storage but was not sent for analysis.';
    else {const a:any=await runCompanyAction('media.analyze',{filename:name,mime_type:mime,base64:asset.base64});if(!a.ok)throw new Error(a.error??'Image analysis failed');analysis+=' Image analysis: '+String(a.output??'No visual analysis returned').slice(0,9000);}
   }else if(mime.startsWith('video/')){
    if(blob.size>40*1024*1024)analysis+=' Video exceeds the current 40MB analysis limit; it is saved privately but was not analyzed.';
    else {const a:any=await runCompanyAction('media.video.analyze',{storage_path:path,mime_type:mime});if(!a.ok)throw new Error(a.error??'Video analysis failed');analysis+=' Video analysis: '+String(a.output??'No video analysis returned').slice(0,9000);}
   }else throw new Error('Only gallery photos and videos are supported.');
   const shared:any=await runCompanyAction('chat',{message:'The owner selected this gallery media for the current task: '+name+'. Private storage path: '+path+'. '+analysis+' Do not print code; report findings and continue the requested task.'});
   return String(shared?.reply??analysis).slice(0,12000);
  }
  case 'search_web': result=await runCompanyAction('tools.search',{query:String(args.query??'')});break;
  case 'scrape_website': result=await runBrowserResearch(String(args.url??''));break;
  case 'hunt_website': result=await runBrowserResearch(String(args.url??''));break;
  case 'audit_apk': result=await runCompanyAction('mobile.audit',{storage_path:String(args.storage_path??'')});break;
  case 'analyze_video': result=await runCompanyAction('media.video.analyze',{storage_path:String(args.storage_path??''),mime_type:String(args.mime_type??'video/mp4')});break;
  case 'generate_blender_scene': result=await runCompanyAction('blender.generate',{prompt:String(args.prompt??'')});break;
  case 'check_blender_status': result=await runCompanyAction('blender.status',{render_id:String(args.render_id??'')});break;
  case 'launch_app': {
   if(Platform.OS!=='android'||!NativeModules.JarvisWake)throw new Error('Android app launching is unavailable in this build.');
   const requested=String(args.app??'').trim();if(!requested)throw new Error('An app name or Android package ID is required.');
   const packageName=await NativeModules.JarvisWake.launchApp(requested);
   return 'Opened '+requested+' ('+packageName+').';
  }
  case 'check_browser_job': {
   const status:any=await runCompanyAction('tools.browser.status',{job_id:String(args.job_id??'')});
   if(status?.status==='completed'){
    const report=status.report??{};
    const shared:any=await runCompanyAction('chat',{message:'The owner asked to check this Chromium browser job. It completed. Review the evidence, summarize the page, distinguish passive observations from hypotheses, and give next steps. Target: '+String(report.final_url??report.requested_url??'unknown')+'. Findings: '+JSON.stringify(report.passive_security_findings??[])+'; headers: '+JSON.stringify(report.security_headers??{})+'; page text: '+String(report.text??'').slice(0,12000)+'; limitations: '+JSON.stringify(report.limitations??[])});
    return {status:'completed',report_url:status.report_url,shared_reply:shared?.reply??'Browser report is complete.'};
   }
   return {status:status?.status??'unknown',detail:status?.detail??status?.error??'No status detail',run_url:status?.run_url??null};
  }
  case 'control_phone': {
   if(Platform.OS!=='android'||!NativeModules.JarvisWake)throw new Error('Android phone control is unavailable in this build.');
   const action=String(args.action??'inspect');
   if(action==='inspect')return await NativeModules.JarvisWake.inspectAccessibilityUi();
   if(action==='tap'){
    const target=String(args.target??'').trim();if(!target)throw new Error('A visible text label is required.');
    const ok=await NativeModules.JarvisWake.tapAccessibilityText(target);if(!ok)throw new Error('Tap was blocked, the label was not found, or Accessibility is not enabled. Sensitive confirmation labels are blocked.');
    return 'Tapped visible UI label: '+target;
   }
   if(action==='type'){
    const value=String(args.text??'');if(!value||value.length>4000)throw new Error('Text is empty or exceeds 4000 characters.');
    const ok=await NativeModules.JarvisWake.typeAccessibilityText(value);if(!ok)throw new Error('Could not type: no focused editable non-password field was found, or Accessibility is not enabled.');
    return 'Text entered into the currently focused non-password field.';
   }
   if(['back','home','recents','notifications','quick_settings'].includes(action)){
    const ok=await NativeModules.JarvisWake.pressAccessibilityAction(action);if(!ok)throw new Error('System action failed or Accessibility is not enabled.');
    return 'Android system action completed: '+action;
   }
   if(action==='open_accessibility_settings'){await NativeModules.JarvisWake.openAccessibilitySettings();return 'Opened Android Accessibility settings. The owner must enable AI Company manually.';}
   throw new Error('Unsupported phone control action.');
  }
  case 'termux_list_files': result=await termuxListFiles(args.path?String(args.path):undefined);break;
  case 'termux_read_file': result=await termuxReadFile(String(args.path??''));break;
  case 'termux_write_file': result=await termuxWriteFile(String(args.path??''),String(args.content??''));break;
  case 'termux_run': result=await termuxRun(Array.isArray(args.argv)?args.argv.map(String):[],args.cwd?String(args.cwd):undefined,Number(args.timeout_seconds??30));break;
  case 'speak_text': {
   const text=String(args.text??'').trim();if(!text||text.length>5000)throw new Error('Speech text must contain 1-5000 characters.');
   const engine=String(args.engine??'auto');
   if(!['auto','kokoro','f5-tts','coqui','openvoice','chatterbox'].includes(engine))throw new Error('Unsupported neural TTS engine.');
   const speech:any=await runCompanyAction('voice.synthesize',{text,engine,language:String(args.language??'en'),voice:String(args.voice??'af_heart'),reference_audio_base64:args.reference_audio_base64?String(args.reference_audio_base64):undefined,reference_text:args.reference_text?String(args.reference_text):undefined});
   if(!speech?.ok||!speech.url)throw new Error(speech?.error??'Speech synthesis failed.');
   await Linking.openURL(speech.url);
   return 'Generated '+String(speech.engine??engine)+' speech and opened the private audio file.';
  }
  case 'generate_image': result=await runCompanyAction('media.generate',{prompt:String(args.prompt??'')});break;
  case 'generate_video': result=await runCompanyAction('media.video.generate',{prompt:String(args.prompt??''),duration:Number(args.duration??8),aspect_ratio:String(args.aspect_ratio??'9:16'),resolution:String(args.resolution??'720p')});break;
  case 'check_image_status': result=await runCompanyAction('media.image.status',{request_id:String(args.request_id??'')});break;
  case 'check_video_status': result=await runCompanyAction('media.video.status',{request_id:String(args.request_id??'')});break;
  case 'execute_code': result=await runCompanyAction('tools.execute',{language:String(args.language??'python'),code:String(args.code??''),stdin:String(args.stdin??'')});break;
  case 'company_group_chat': result=await runCompanyAction('chat',{message:String(args.message??'')});break;
  case 'execute_task': {
   const created:any=await runCompanyAction('task.create_and_orchestrate',{title:String(args.title??'Voice requested task'),description:String(args.description??'')});
   if(!created.task_id)throw new Error(created.error??'Task could not be queued');
   result=await runCompanyAction('task.run',{task_id:created.task_id});break;
  }
  default: throw new Error('This voice tool is not allowed');
 }
 if(name==='company_group_chat')return String(result?.reply??'The five agents did not return a reply.').slice(0,12000);
 return JSON.stringify(result).slice(0,12000);
}
function resample(samples:Float32Array,sourceRate:number,targetRate:number){if(sourceRate===targetRate)return samples;const length=Math.max(1,Math.floor(samples.length*targetRate/sourceRate));const out=new Float32Array(length);for(let i=0;i<length;i++){const pos=i*sourceRate/targetRate,left=Math.floor(pos),right=Math.min(samples.length-1,left+1),fraction=pos-left;out[i]=samples[left]*(1-fraction)+samples[right]*fraction;}return out;}
function pcm16Base64(samples:Float32Array){
 const pcm=new Int16Array(samples.length);
 for(let i=0;i<samples.length;i++){const v=Math.max(-1,Math.min(1,samples[i]));pcm[i]=v<0?v*32768:v*32767;}
 const bytes=new Uint8Array(pcm.buffer);let binary='';for(let i=0;i<bytes.length;i+=0x4000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x4000));return btoa(binary);
}
export default function Voice({inline=false,onClose}:{inline?:boolean;onClose?:()=>void}){
 const [status,setStatus]=useState('Disconnected'),[transcript,setTranscript]=useState(''),[busy,setBusy]=useState(false),[mode,setMode]=useState<'gemini'|'pipecat'>('gemini');
 const socket=useRef<WebSocket|null>(null),recorder=useRef<AudioRecorder|null>(null),context=useRef<AudioContext|null>(null),queue=useRef<any>(null),ready=useRef(false),playing=useRef(false),mutedRef=useRef(false),listeningRef=useRef(false),decodeChain=useRef(Promise.resolve()),peer=useRef<any>(null),localStream=useRef<any>(null),pipecatSession=useRef<any>(null),pendingIce=useRef<any[]>([]);
 const stop=async()=>{
  ready.current=false;listeningRef.current=false;mutedRef.current=false;
  try{recorder.current?.clearOnAudioReady();if(recorder.current?.isRecording())await recorder.current.stop();}catch{}
  try{if(socket.current&&socket.current.readyState===WebSocket.OPEN)socket.current.send(JSON.stringify({realtimeInput:{audioStreamEnd:true}}));socket.current?.close();}catch{}
  socket.current=null;
  try{peer.current?.close();}catch{}
  peer.current=null;
  try{localStream.current?.getTracks?.().forEach((track:any)=>track.stop());}catch{}
  localStream.current=null;
  pendingIce.current=[];
  const activePipecat=pipecatSession.current;pipecatSession.current=null;
  if(activePipecat?.close_url&&activePipecat?.session_token){void fetch(activePipecat.close_url,{method:'DELETE',headers:{Authorization:'Bearer '+activePipecat.session_token}}).catch(()=>{});}
  try{queue.current?.clearBuffers();}catch{}
  try{await AudioManager.setAudioSessionActivity(false);}catch{}
  setStatus('Disconnected');setBusy(false);
  if(Platform.OS==='android'&&NativeModules.JarvisWake?.resumeIfEnabled){try{await NativeModules.JarvisWake.resumeIfEnabled();}catch{}}
 };
 const startPipecat=async()=>{
  await stop();setMode('pipecat');setBusy(true);setTranscript('');setStatus('Creating private Pipecat voice session...');
  try{
   if(Platform.OS==='android'&&NativeModules.JarvisWake?.pauseForVoice)await NativeModules.JarvisWake.pauseForVoice();
   const permission=await AudioManager.requestRecordingPermissions();if(permission!=='Granted')throw new Error('Microphone permission is required for Pipecat voice.');
   AudioManager.setSystemOptions({ios:{category:'playAndRecord',mode:'voiceChat',options:['defaultToSpeaker']},android:{mode:'inCommunication',communicationDevice:'speaker'}});
   await AudioManager.setAudioSessionActivity(true);
   const created:any=await runCompanyAction('specialist.call',{operation:'voice.session',payload:{language:'hi',voice:'hf_alpha'}});
   const session=created?.session;if(!created?.ok||!session?.session_id||!session?.session_token||!session?.signaling_url||!session?.ice_url)throw new Error(created?.error??'Pipecat session service is not configured or returned an incomplete session.');
   const closeUrl=String(session.signaling_url).replace(/\/offer\/?$/,'');
   pipecatSession.current={...session,close_url:closeUrl};
   const stream=await mediaDevices.getUserMedia({audio:true,video:false});localStream.current=stream;
   const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]}) as RTCPeerConnection & {
    onicecandidate: ((event:any)=>void) | null;
    ontrack: ((event:any)=>void) | null;
    onconnectionstatechange: (()=>void) | null;
   };peer.current=pc;
   stream.getTracks().forEach((track:any)=>pc.addTrack(track,stream));
   let pcId:string|null=null;
   const sendCandidates=async(candidates:any[])=>{
    if(!pcId||!candidates.length)return;
    const response=await fetch(session.ice_url,{method:'POST',headers:{Authorization:'Bearer '+session.session_token,'Content-Type':'application/json'},body:JSON.stringify({pc_id:pcId,candidates:candidates.map((candidate:any)=>({candidate:String(candidate.candidate??''),sdp_mid:candidate.sdpMid??candidate.sdp_mid??'',sdp_mline_index:candidate.sdpMLineIndex??candidate.sdp_mline_index??0}))})});
    if(!response.ok)throw new Error('Pipecat ICE negotiation failed: HTTP '+response.status);
   };
   pc.onicecandidate=(event:any)=>{
    if(!event.candidate)return;
    const candidate=event.candidate.toJSON?.()??event.candidate;
    if(pcId)void sendCandidates([candidate]).catch((error:any)=>setStatus(String(error)));
    else pendingIce.current.push(candidate);
   };
   pc.ontrack=()=>setStatus('Live · Pipecat open-source voice');
   pc.onconnectionstatechange=()=>{
    const state=pc.connectionState;
    if(state==='connected')setStatus('Live · Pipecat open-source voice');
    else if(state==='failed'||state==='disconnected')setStatus('Pipecat connection '+state);
   };
   setStatus('Requesting WebRTC audio connection...');
   const offer=await pc.createOffer();await pc.setLocalDescription(offer);
   const response=await fetch(session.signaling_url,{method:'POST',headers:{Authorization:'Bearer '+session.session_token,'Content-Type':'application/json'},body:JSON.stringify({sdp:offer.sdp,type:offer.type})});
   const answer=await response.json().catch(()=>({}));
   if(!response.ok||answer.ok!==true||!answer.sdp)throw new Error(String(answer.detail??answer.error??'Pipecat WebRTC offer was rejected.'));
   pcId=String(answer.pc_id??'');if(!pcId)throw new Error('Pipecat did not return a peer connection ID.');
   await pc.setRemoteDescription(new RTCSessionDescription({type:answer.type??'answer',sdp:answer.sdp}));
   const queued=pendingIce.current.splice(0);if(queued.length)await sendCandidates(queued);
   setStatus('Connecting · Pipecat voice');
  }catch(error){
   const message=error instanceof Error?error.message:String(error);await stop();setMode('pipecat');setStatus('Pipecat unavailable · '+message);
  }
 };
 useEffect(()=>{if(Platform.OS==='android'&&NativeModules.JarvisWake?.pauseForVoice)NativeModules.JarvisWake.pauseForVoice().catch(()=>{});return()=>{void stop();};},[]);
 const start=async()=>{
  setBusy(true);setTranscript('');setStatus('Requesting secure Gemini Live token...');
  try{
   if(Platform.OS==='android'&&NativeModules.JarvisWake?.pauseForVoice)await NativeModules.JarvisWake.pauseForVoice();
   const permission=await AudioManager.requestRecordingPermissions();if(permission!=='Granted'){Alert.alert('Microphone permission needed','AI Company uses the microphone only for live voice chat. Allow Microphone permission in Android Settings → Apps → AI Company Ultimate → Permissions → Microphone, then try again.',[{text:'Not now',style:'cancel'},{text:'Open Settings',onPress:()=>{void Linking.openSettings();}}]);throw new Error('Microphone permission is required for live voice chat. Enable it in Android Settings → Apps → AI Company Ultimate → Permissions → Microphone.');}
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
    ws.send(JSON.stringify({setup:{model:token.model,generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Aoede'}}}},inputAudioTranscription:{},outputAudioTranscription:{},tools:[{function_declarations:[
    {name:'select_gallery_media',description:'Open the Android system photo picker only when the owner explicitly asks you to choose or use a photo or video from the phone gallery. The owner chooses the exact media; upload it to private Supabase Storage, analyze it when within limits, then share the findings in the same five-agent chat.',parameters:{type:'OBJECT',properties:{},required:[]}},
    {name:'search_web',description:'Search the public web for current information. Use when the owner asks to research or find information.',parameters:{type:'OBJECT',properties:{query:{type:'STRING',description:'Search query'}},required:['query']}},
    {name:'scrape_website',description:'Use an isolated Chromium browser to render and extract a public website page, DOM, links, forms and security headers. Passive unauthenticated research only.',parameters:{type:'OBJECT',properties:{url:{type:'STRING'}},required:['url']}},
    {name:'hunt_website',description:'Use isolated Chromium for a passive defensive website review, then discuss the evidence with all five agents in the shared chat. No login, form submission or exploitation.',parameters:{type:'OBJECT',properties:{url:{type:'STRING'}},required:['url']}},
    {name:'audit_apk',description:'Run a static security inspection on an APK already uploaded to the owner private cloud. Provide its private storage path.',parameters:{type:'OBJECT',properties:{storage_path:{type:'STRING'}},required:['storage_path']}},
    {name:'analyze_video',description:'Analyze a video already uploaded to private Supabase Storage, including visual events and available audio/dialogue. Use only the owner private storage path.',parameters:{type:'OBJECT',properties:{storage_path:{type:'STRING'},mime_type:{type:'STRING'}},required:['storage_path','mime_type']}},
    {name:'generate_blender_scene',description:'Generate a constrained 3D scene and animation using the temporary Blender cloud runner. This starts a compute job only when explicitly requested.',parameters:{type:'OBJECT',properties:{prompt:{type:'STRING'}},required:['prompt']}},
    {name:'launch_app',description:'Launch an installed Android app by common name (WhatsApp, YouTube, Chrome, Telegram, Instagram, Facebook, Gmail, Maps, Settings, Messages, Phone, Spotify) or exact package ID. Only launch when the owner explicitly asks. Does not grant permissions or perform actions inside the app.',parameters:{type:'OBJECT',properties:{app:{type:'STRING'}},required:['app']}},
    {name:'check_browser_job',description:'Check an existing isolated Chromium browser research job using its job ID. If completed, bring the report back into the shared five-agent chat.',parameters:{type:'OBJECT',properties:{job_id:{type:'STRING'}},required:['job_id']}},
    {name:'control_phone',description:'Use the owner-enabled Android Accessibility service only when the owner directly asks to control the phone. Actions: inspect current visible screen, tap a visible text label (sensitive confirmation labels are blocked), type into the currently focused non-password field, or press back/home/recents/notifications/quick_settings. Never submit payments, purchases, transfers, deletions, installs or permission confirmations. If not enabled, open Accessibility settings and ask the owner to enable AI Company manually.',parameters:{type:'OBJECT',properties:{action:{type:'STRING',enum:['inspect','tap','type','back','home','recents','notifications','quick_settings','open_accessibility_settings']},target:{type:'STRING'},text:{type:'STRING'}},required:['action']}},
    {name:'termux_list_files',description:'List files inside the paired local Termux workspace or shared storage. Never assume a path; list first.',parameters:{type:'OBJECT',properties:{path:{type:'STRING'}},required:[]}},
    {name:'termux_read_file',description:'Read a text file from the paired local Termux workspace or shared storage.',parameters:{type:'OBJECT',properties:{path:{type:'STRING'}},required:['path']}},
    {name:'termux_write_file',description:'Write or update a text file only inside the paired Termux AI Company workspace.',parameters:{type:'OBJECT',properties:{path:{type:'STRING'},content:{type:'STRING'}},required:['path','content']}},
    {name:'termux_run',description:'Run an allowlisted build or Git command inside the paired Termux AI Company workspace. Never use destructive commands, shell interpreters, or run commands outside the workspace.',parameters:{type:'OBJECT',properties:{argv:{type:'ARRAY',items:{type:'STRING'}},cwd:{type:'STRING'},timeout_seconds:{type:'INTEGER'}},required:['argv']}},
    {name:'speak_text',description:'Generate spoken audio using the best available private neural TTS engine. Auto tries Kokoro first, then other configured engines, and finally Edge TTS; voice-cloning engines require user-authorized reference audio.',parameters:{type:'OBJECT',properties:{text:{type:'STRING'},engine:{type:'STRING'},language:{type:'STRING'},voice:{type:'STRING'},reference_audio_base64:{type:'STRING'},reference_text:{type:'STRING'}},required:['text']}},
    {name:'generate_image',description:'Generate an image and save it to the owner private cloud storage.',parameters:{type:'OBJECT',properties:{prompt:{type:'STRING',description:'Detailed image prompt'}},required:['prompt']}},
    {name:'check_image_status',description:'Check a previously queued ComfyUI image generation job and save the completed image.',parameters:{type:'OBJECT',properties:{request_id:{type:'STRING'}},required:['request_id']}},
    {name:'check_blender_status',description:'Check the status of a previously generated Blender render and return its private video URL when complete.',parameters:{type:'OBJECT',properties:{render_id:{type:'STRING'}},required:['render_id']}},
    {name:'generate_video',description:'Generate a video with the self-hosted LTX open-weight GPU worker. No paid Grok API fallback is used. Only call when the owner explicitly asks to generate a video.',parameters:{type:'OBJECT',properties:{prompt:{type:'STRING'},duration:{type:'INTEGER'},aspect_ratio:{type:'STRING'},resolution:{type:'STRING'}},required:['prompt']}},
    {name:'check_video_status',description:'Check a previously created LTX GPU video job using its request ID and return the saved MP4 link.',parameters:{type:'OBJECT',properties:{request_id:{type:'STRING'}},required:['request_id']}},
    {name:'execute_code',description:'Execute a short code snippet in the remote sandbox and return stdout/stderr.',parameters:{type:'OBJECT',properties:{language:{type:'STRING'},code:{type:'STRING'},stdin:{type:'STRING'}},required:['language','code']}},
    {name:'company_group_chat',description:'Send the owner request into the same persistent AI Company shared chat. All five company agents will read the shared history, discuss sequentially, save their own replies in the shared room, and all five agents contribute independently to the same chat. Use for normal questions, planning, analysis and collaboration. Do not create a background task unless the owner explicitly asks for execution.',parameters:{type:'OBJECT',properties:{message:{type:'STRING',description:'The exact owner request or question'}},required:['message']}},
    {name:'execute_task',description:'Create and actually execute a multi-step task using the company AI agents. Use only when the owner explicitly asks you to perform work.',parameters:{type:'OBJECT',properties:{title:{type:'STRING'},description:{type:'STRING'}},required:['title','description']}}
   ]}],systemInstruction:{parts:[{text:'You are AI Company Ultimate, a senior-level multilingual voice assistant and operating partner. Always reply in the same language and mix of languages the owner uses, including natural Hindi, Hinglish, and English code-switching. Speak clearly and naturally, keep spoken answers concise unless asked for detail, and help with advanced research, software engineering, debugging, architecture, media, video, voice, 3D, automation, and project execution. For normal questions, planning or team discussion, call company_group_chat so all five independent agents participate in the persistent shared room; do not act as a leader or manager, and speak naturally about the combined team findings without exposing code or raw JSON. Use speak_text only when the owner explicitly asks for a separate synthesized spoken audio output; default to automatic best-available engine selection and match the requested language. Use select_gallery_media only when the owner explicitly asks to use or choose a photo/video from the phone gallery. Never browse the gallery silently. Use control_phone only for direct owner instructions and only after the owner has manually enabled Android Accessibility; never perform payments, purchases, transfers, deletions, installations or permission confirmations. Use execute_task only when the owner explicitly asks you to perform background work. Ask one focused clarification only when essential. Never claim a tool action, file change, test, or deployment happened unless confirmed. If a request needs tools unavailable in this voice session, say so plainly and direct the owner to the relevant in-app workflow.'}]}}}));
   };
   ws.onmessage=(event)=>{
    try{
     const message=JSON.parse(String(event.data));
     if(message.setupComplete){ready.current=true;setStatus('Live · microphone streaming');void audioContext.resume();void audioRecorder.start().then(()=>{listeningRef.current=true;}).catch(error=>{setStatus(String(error));void stop();});return;}
     if(message.toolCall?.functionCalls?.length){
      void (async()=>{
       const responses=[];
       for(const call of message.toolCall.functionCalls){
        try{const output=await executeVoiceTool(String(call.name??''),call.args??{});responses.push({id:call.id,name:call.name,response:{result:output}});}
        catch(error){responses.push({id:call.id,name:call.name,response:{error:String(error instanceof Error?error.message:error).slice(0,1000)}});}
       }
       if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({toolResponse:{functionResponses:responses}}));
      })();
     }
     const content=message.serverContent;
     if(content?.interrupted){queue.current?.clearBuffers();return;}
     if(content?.inputTranscription?.text)setTranscript(v=>v+'\nYou: '+content.inputTranscription.text);
     if(content?.outputTranscription?.text)setTranscript(v=>v+'\nAI: '+content.outputTranscription.text);
     for(const part of content?.modelTurn?.parts??[]){
      const audio=part.inlineData??part.inline_data;
      if(audio?.data){
       decodeChain.current=decodeChain.current.then(async()=>{const rate=Number((audio.mimeType??audio.mime_type??'').match(/rate=(\d+)/)?.[1]??24000);const buffer=await audioContext.decodePCMInBase64(audio.data,rate,1);if(!mutedRef.current){queue.current?.enqueueBuffer(buffer);if(!playing.current){queue.current?.start();playing.current=true;}}});
      }
     }
    }catch(e){setTranscript(v=>v+'\n[Message parse error] '+String(e));}
   };
   ws.onerror=()=>{setStatus('Gemini Live connection error');};
   ws.onclose=event=>{ready.current=false;void stop().then(()=>setStatus('Disconnected · '+event.code));};
  }catch(e){setStatus(e instanceof Error?e.message:String(e));await stop();}
 };
 useEffect(()=>{void start();},[]);
  const panel=<><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Heading>Voice chat</Heading>{onClose?<Pressable onPress={()=>{void stop();onClose();}}><Text style={{color:palette.accent,fontWeight:'700'}}>Close</Text></Pressable>:null}</View><Muted>Gemini Live handles shared five-agent tools. Pipecat provides the optional open-source realtime voice path with Kokoro speech.</Muted><Card><Text style={styles.text}>Status: {status}</Text><Pressable style={styles.button} onPress={busy?stop:start}><Text style={styles.buttonText}>{busy?'End voice':'🎙 Start voice'}</Text></Pressable><Pressable style={[styles.button,{backgroundColor:palette.panel,borderWidth:1,borderColor:palette.line}]} onPress={()=>{if(mode==='gemini')void startPipecat();else{void stop().then(()=>start());}}}><Text style={styles.buttonText}>{mode==='gemini'?'Switch to Pipecat · Kokoro voice':'Switch to Gemini Live · tools + team chat'}</Text></Pressable><Text style={styles.small}>{mode==='gemini'?'Gemini Live · tool calling · five-agent shared chat':'Pipecat · Whisper STT · Kokoro TTS · WebRTC'}</Text></Card><Card><Text style={styles.text}>Voice transcript</Text><ScrollView style={{maxHeight:inline?150:300}}><Text selectable style={styles.text}>{transcript||'Your voice conversation will appear here.'}</Text></ScrollView></Card></>;
  return inline?<View style={{backgroundColor:palette.panel,borderColor:palette.line,borderWidth:1,borderRadius:18,padding:12,gap:10,maxHeight:340}}>{panel}</View>:<Screen>{panel}</Screen>;
}