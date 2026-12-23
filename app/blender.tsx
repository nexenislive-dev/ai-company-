import React,{useEffect,useState} from 'react';
import {Text,Pressable,Image,TextInput,Linking} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {supabase} from '../lib/supabase';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';

export default function Blender(){
 const [file,setFile]=useState<any>(null),[prompt,setPrompt]=useState('A futuristic glass-and-chrome city plaza at sunset, cinematic lighting, animated camera-ready composition'),[width,setWidth]=useState('1280'),[height,setHeight]=useState('720'),[frame,setFrame]=useState('1'),[busy,setBusy]=useState(false),[status,setStatus]=useState('Describe a scene or select an existing .blend file.'),[imageUrl,setImageUrl]=useState(''),[latestVideo,setLatestVideo]=useState<any>(null),[renderId,setRenderId]=useState('');
 useEffect(()=>{
  if(!renderId)return;
  let cancelled=false, timer:any=null, finished=false;
  const poll=async()=>{
   try{
    const result:any=await runCompanyAction('blender.status',{render_id:renderId});
    if(cancelled)return;
    if(result.status==='completed'&&result.url){
     finished=true;
     setLatestVideo({...result.artifact,url:result.url});
     setStatus('Blender animation is ready. The MP4 is saved in private Supabase Storage. Tap Open generated MP4 to play it.');
    }else if(result.status==='failed'){
     finished=true;
     setStatus(result.error??'Blender cloud render failed. Open the render job report and retry after fixing the issue.');
    }else{
     setStatus('Blender cloud render: '+(result.status??'queued')+'. Checking again automatically in 10 seconds.');
    }
   }catch(e){
    if(!cancelled)setStatus('Blender status check failed: '+(e instanceof Error?e.message:String(e))+' — retrying automatically.');
   }finally{
    if(!cancelled&&!finished)timer=setTimeout(poll,10000);
   }
  };
  timer=setTimeout(poll,10000);
  return()=>{cancelled=true;if(timer)clearTimeout(timer);};
 },[renderId]);
 const choose=async()=>{const r=await DocumentPicker.getDocumentAsync({type:'application/octet-stream',copyToCacheDirectory:true});if(r.canceled)return;const f=r.assets[0];if(!f.name.toLowerCase().endsWith('.blend')){setStatus('Only .blend files are accepted.');return;}if(f.size&&f.size>25_000_000){setStatus('File exceeds 25MB limit.');return;}setFile(f);setStatus('Selected: '+f.name);setImageUrl('');};
 const generate=async()=>{if(!prompt.trim())return;setBusy(true);setImageUrl('');setStatus('AI is planning the 3D scene. Starting a temporary Blender cloud runner...');try{const result:any=await runCompanyAction('blender.generate',{prompt:prompt.trim()});if(!result.ok||result.status!=='queued')throw new Error(result.error??'Blender cloud job could not be queued');setRenderId(result.render_id);setStatus('3D scene accepted. Temporary cloud Blender runner is rendering the animation. It will be saved in private Supabase Storage.');}catch(e){setStatus(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const render=async()=>{if(!file)return;setBusy(true);setImageUrl('');setStatus('Uploading scene to private cloud storage...');try{const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error('Sign in required');const blob=await (await fetch(file.uri)).blob();const path=user.id+'/blender/'+Date.now()+'-'+file.name;const {error}=await supabase.storage.from('company-files').upload(path,blob,{contentType:'application/octet-stream',upsert:false});if(error)throw error;setStatus('Scene uploaded. Starting Blender render...');const result:any=await runCompanyAction('blender.render',{storage_path:path,width:Number(width),height:Number(height),frame:Number(frame)});if(!result.ok||!result.url)throw new Error(result.error??'No rendered image returned');setImageUrl(result.url);setStatus('Render completed. '+result.size_bytes+' bytes saved to private cloud storage.');}catch(e){setStatus(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const refresh=async()=>{if(!renderId){setStatus('Generate a scene first so there is a render job to check.');return;}setBusy(true);try{const result:any=await runCompanyAction('blender.status',{render_id:renderId});if(result.status!=='completed'){setStatus(result.error??'Blender render status: '+result.status+'. '+(result.detail??''));return;}setLatestVideo({...result.artifact,url:result.url});setStatus('Blender animation is ready in private Supabase Storage. Tap Open generated MP4 to play it.');}catch(e){setStatus(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Blender Studio</Heading><Muted>Generate an animated 3D scene from a prompt using a temporary cloud runner, or render an existing .blend file. Jobs run only when requested. Source and outputs are stored in private Supabase Storage; no 24/7 Blender server is required.</Muted><Card><Text style={styles.text}>Create a 3D scene from a prompt</Text><TextInput value={prompt} onChangeText={setPrompt} multiline style={[styles.input,{minHeight:110,textAlignVertical:'top'}]} placeholder="Describe the scene, objects, lighting and motion..." placeholderTextColor={palette.muted}/><Pressable style={styles.button} onPress={generate} disabled={busy||!prompt.trim()}><Text style={styles.buttonText}>{busy?'Starting...':'Generate 3D animation'}</Text></Pressable><Pressable style={styles.button} onPress={refresh} disabled={busy}><Text style={styles.buttonText}>Check completed Blender animation</Text></Pressable>{latestVideo?<><Text style={styles.small}>Latest: {latestVideo.name}</Text><Pressable style={styles.button} onPress={()=>latestVideo.url&&Linking.openURL(latestVideo.url)}><Text style={styles.buttonText}>Open generated MP4</Text></Pressable></>:null}</Card><Card><Text style={styles.text}>Render an existing .blend file</Text><Pressable style={styles.button} onPress={choose}><Text style={styles.buttonText}>Choose .blend file</Text></Pressable><Text style={styles.text}>{file?.name??'No scene selected'}</Text><TextInput value={width} onChangeText={setWidth} keyboardType="numeric" style={styles.input} placeholder="Width" placeholderTextColor={palette.muted}/><TextInput value={height} onChangeText={setHeight} keyboardType="numeric" style={styles.input} placeholder="Height" placeholderTextColor={palette.muted}/><TextInput value={frame} onChangeText={setFrame} keyboardType="numeric" style={styles.input} placeholder="Frame" placeholderTextColor={palette.muted}/><Pressable style={styles.button} onPress={render} disabled={busy||!file}><Text style={styles.buttonText}>{busy?'Rendering...':'Render with Blender'}</Text></Pressable></Card><Card><Text selectable style={styles.text}>{status}</Text></Card>{imageUrl?<Card><Text style={styles.text}>Rendered output</Text><Image source={{uri:imageUrl}} style={{width:'100%',height:280}} resizeMode="contain"/></Card>:null}</Screen>;
}
