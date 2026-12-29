import React,{useState} from 'react';
import {Text,Pressable,TextInput,Image,Linking} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {supabase} from '../lib/supabase';
import {palette} from '../lib/ui';
export default function Media(){
 const [name,setName]=useState(''),[result,setResult]=useState(''),[busy,setBusy]=useState(false),[prompt,setPrompt]=useState(''),[imageUrl,setImageUrl]=useState(''),[imageRequestId,setImageRequestId]=useState(''),[imageStatus,setImageStatus]=useState('');
 const [videoPrompt,setVideoPrompt]=useState(''),[videoRequestId,setVideoRequestId]=useState(''),[videoUrl,setVideoUrl]=useState(''),[videoStatus,setVideoStatus]=useState(''),[videoDuration,setVideoDuration]=useState('5'),[videoAspect,setVideoAspect]=useState('9:16'),[videoResolution,setVideoResolution]=useState('480p');
 const analyze=async()=>{const pick=await DocumentPicker.getDocumentAsync({type:['application/pdf','image/*','application/vnd.android.package-archive','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/rtf'],copyToCacheDirectory:true});if(pick.canceled)return;const file=pick.assets[0];setName(file.name);setBusy(true);setResult('Reading selected file...');setImageUrl('');
  try{
   if(file.name.toLowerCase().endsWith('.apk')||(file.mimeType??'').includes('android.package-archive')){
    if(file.size&&file.size>50*1024*1024)throw new Error('APK exceeds the 50MB analysis limit.');
    const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error('Private workspace session is unavailable.');
    setResult('Uploading APK to private Supabase Storage...');
    const blob=await (await fetch(file.uri)).blob();
    const path=user.id+'/uploads/apk/'+Date.now()+'-'+file.name.replace(/[^A-Za-z0-9._-]/g,'_');
    const {error}=await supabase.storage.from('company-files').upload(path,blob,{contentType:'application/vnd.android.package-archive',upsert:false});if(error)throw error;
    setResult('APK saved in cloud. Running static archive and DEX security checks...');
    const response:any=await runCompanyAction('mobile.audit',{storage_path:path});
    if(!response.ok)throw new Error(response.error??'APK static audit failed');
    const lines=['APK static audit complete', 'File: '+file.name, 'Findings: '+(response.findings?.length??0), ...(response.findings??[]).map((x:any)=>x.severity.toUpperCase()+' · '+x.title+' — '+x.evidence), '', response.analysis??'', '', 'Limitations: '+(response.limitations??[]).join(' '), response.report_url?'Cloud report: '+response.report_url:''];
    setResult(lines.join('\\n'));
   }else if(/\.(?:docx|xlsx|pptx|odt|ods|odp|rtf)$/i.test(file.name)){
    if(file.size&&file.size>25*1024*1024)throw new Error('Document exceeds the 25MB analysis limit.');
    const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error('Private workspace session is unavailable.');
    const safeName=file.name.replace(/[^A-Za-z0-9._-]/g,'_');const path=user.id+'/chat-attachments/'+Date.now()+'-'+safeName;
    const blob=await (await fetch(file.uri)).blob();const {error}=await supabase.storage.from('company-files').upload(path,blob,{contentType:file.mimeType??'application/octet-stream',upsert:false});if(error)throw error;
    setResult('Document uploaded. Extracting text, tables and slide content...');
    const analyzed:any=await runCompanyAction('media.document.analyze',{storage_path:path});if(!analyzed.ok)throw new Error(analyzed.error??'Document analysis failed');
    setResult(analyzed.output??'No document analysis returned');
   }else{
    const base64=await FileSystem.readAsStringAsync(file.uri,{encoding:FileSystem.EncodingType.Base64});
    const response:any=await runCompanyAction('media.analyze',{filename:file.name,mime_type:file.mimeType??'application/octet-stream',base64});
    setResult(response.output??'No analysis returned');
   }
  }catch(e){setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}
 };
 const generate=async()=>{if(!prompt.trim())return;setBusy(true);setResult('Queueing image on the private ComfyUI GPU worker...');setImageUrl('');setImageRequestId('');setImageStatus('');try{const r:any=await runCompanyAction('media.generate',{prompt});if(!r.request_id)throw new Error(r.error??'ComfyUI did not return a job ID');setImageRequestId(r.request_id);setImageStatus(r.status??'queued');setResult('Image generation queued. Request ID: '+r.request_id+'. Check status to save the finished image.');}catch(e){setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const checkImage=async()=>{if(!imageRequestId)return;setBusy(true);setImageStatus('checking');try{const r:any=await runCompanyAction('media.image.status',{request_id:imageRequestId});setImageStatus(r.status??'unknown');if(r.status==='done'&&r.url){setImageUrl(r.url);setResult('Image generated by ComfyUI and saved to private Supabase Storage.');}else if(r.error)setResult(String(r.error));else setResult('Image is still rendering. Check again in a little while.');}catch(e){setImageStatus('failed');setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const generateVideo=async()=>{if(!videoPrompt.trim())return;const duration=Number(videoDuration);if(!Number.isInteger(duration)||duration<2||duration>10){setResult('LTX video duration must be 2–10 seconds.');return;}setBusy(true);setVideoUrl('');setVideoStatus('Submitting to self-hosted LTX GPU worker...');setResult('Starting video generation. Rendering may take several minutes.');
  try{const payload:any={prompt:videoPrompt,duration,aspect_ratio:videoAspect,resolution:videoResolution};const r:any=await runCompanyAction('media.video.generate',payload);if(!r.request_id)throw new Error(r.error??'LTX worker did not return a request ID');setVideoRequestId(r.request_id);setVideoStatus('Queued · '+r.status);setResult('Video job created. Request ID: '+r.request_id+'\nUse Check video status to fetch the saved video when rendering completes.');}
  catch(e){setVideoStatus('Failed');setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}
 };
 const checkVideo=async()=>{if(!videoRequestId)return;setBusy(true);setVideoStatus('Checking render status...');try{const r:any=await runCompanyAction('media.video.status',{request_id:videoRequestId});setVideoStatus(r.status??'Unknown');if(r.status==='done'&&r.url){setVideoUrl(r.url);setResult('Video rendered and saved to your private Supabase Storage. File size: '+(r.size_bytes?Math.round(r.size_bytes/1024/1024)+' MB':'saved')+'.');}else if(r.error)setResult(String(r.error));else setResult('Video is still rendering. Check again in a little while.');}catch(e){setVideoStatus('Status check failed');setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Media Studio</Heading><Muted>ComfyUI open-source image generation, LTX text-to-video rendering and file analysis. Generated media is copied into your private cloud storage.</Muted>
 <Card><Text style={styles.text}>AI Video Studio · LTX open-weight GPU worker</Text><Muted>Generate a real MP4 from a text prompt using the connected self-hosted LTX GPU worker. Supported duration: 2–10 seconds. No paid Grok API fallback is used.</Muted><TextInput value={videoPrompt} onChangeText={setVideoPrompt} multiline style={[styles.input,{minHeight:100}]} placeholder="Describe the scene, camera movement, lighting, subject actions, style and sound..." placeholderTextColor={palette.muted}/>
 <Text style={styles.text}>Duration (seconds)</Text><TextInput value={videoDuration} onChangeText={setVideoDuration} keyboardType="number-pad" style={styles.input} placeholder="8" placeholderTextColor={palette.muted}/>
 <Text style={styles.text}>Aspect ratio</Text><Text style={styles.small}>{['9:16','16:9','1:1'].map(v=><Text key={v} onPress={()=>setVideoAspect(v)} style={{color:videoAspect===v?palette.accent:palette.text}}>  {v}  </Text>)}</Text>
 <Text style={styles.text}>Resolution</Text><Text style={styles.small}>{['480p','720p'].map(v=><Text key={v} onPress={()=>setVideoResolution(v)} style={{color:videoResolution===v?palette.accent:palette.text}}>  {v}  </Text>)}</Text>
 <Pressable onPress={generateVideo} style={styles.button} disabled={busy||!videoPrompt.trim()}><Text style={styles.buttonText}>{busy?'Working...':'Generate video'}</Text></Pressable>
 {videoRequestId?<><Text style={styles.text}>Render status: {videoStatus}</Text><Pressable onPress={checkVideo} style={styles.button} disabled={busy}><Text style={styles.buttonText}>Check video status / save completed video</Text></Pressable></>:null}
 {videoUrl?<Pressable onPress={()=>Linking.openURL(videoUrl)} style={styles.button}><Text style={styles.buttonText}>Open generated video</Text></Pressable>:null}</Card>
 <Card><Text style={styles.text}>Generate an image · ComfyUI open-source GPU worker</Text><Muted>Default checkpoint: sd_xl_base_1.0.safetensors. The ComfyUI model volume must contain that checkpoint before generation.</Muted><TextInput value={prompt} onChangeText={setPrompt} multiline style={[styles.input,{minHeight:80}]} placeholder="Describe the image..." placeholderTextColor={palette.muted}/><Pressable onPress={generate} style={styles.button} disabled={busy}><Text style={styles.buttonText}>Generate image with ComfyUI</Text></Pressable>{imageRequestId&&!imageUrl?<><Text style={styles.text}>Image status: {imageStatus}</Text><Pressable onPress={checkImage} style={styles.button} disabled={busy}><Text style={styles.buttonText}>Check image status / save completed image</Text></Pressable></>:null}{imageUrl?<Image source={{uri:imageUrl}} style={{width:'100%',height:260,borderRadius:12}} resizeMode="contain"/>:null}</Card>
 <Card><Text style={styles.text}>Analyze PDF, photo or APK</Text><Pressable onPress={analyze} style={styles.button} disabled={busy}><Text style={styles.buttonText}>{busy?'Working...':'Choose PDF, photo or APK'}</Text></Pressable><Text style={styles.text}>{name}</Text></Card>
 <Card><Text style={styles.text}>Result</Text><Text selectable style={styles.text}>{result||'No media task yet.'}</Text></Card></Screen>;
}
