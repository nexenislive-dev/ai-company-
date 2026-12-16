import React,{useState} from 'react';
import {Text,Pressable,TextInput,Image} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
export default function Media(){
 const [name,setName]=useState(''),[result,setResult]=useState(''),[busy,setBusy]=useState(false),[prompt,setPrompt]=useState(''),[imageUrl,setImageUrl]=useState('');
 const analyze=async()=>{const pick=await DocumentPicker.getDocumentAsync({type:['application/pdf','image/*'],copyToCacheDirectory:true});if(pick.canceled)return;const file=pick.assets[0];setName(file.name);setBusy(true);setResult('Reading file and sending to Gemini Vision...');setImageUrl('');
  try{const base64=await FileSystem.readAsStringAsync(file.uri,{encoding:FileSystem.EncodingType.Base64});const response:any=await runCompanyAction('media.analyze',{filename:file.name,mime_type:file.mimeType??'application/octet-stream',base64});setResult(response.output??'No analysis returned');}
  catch(e){setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}
 };
 const generate=async()=>{if(!prompt.trim())return;setBusy(true);setResult('Generating image...');setImageUrl('');try{const r:any=await runCompanyAction('media.generate',{prompt});setImageUrl(r.url??'');setResult(r.path?'Generated image saved in private cloud storage.':'No image returned.');}catch(e){setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Media Studio</Heading><Muted>Gemini Vision analyzes PDFs/images. Gemini Nano Banana creates images and stores them in private Supabase Storage.</Muted>
 <Card><Text style={styles.text}>Generate an image</Text><TextInput value={prompt} onChangeText={setPrompt} multiline style={[styles.input,{minHeight:80}]} placeholder="Describe the image..." placeholderTextColor={palette.muted}/><Pressable onPress={generate} style={styles.button} disabled={busy}><Text style={styles.buttonText}>Generate image</Text></Pressable>{imageUrl?<Image source={{uri:imageUrl}} style={{width:'100%',height:260,borderRadius:12}} resizeMode="contain"/>:null}</Card>
 <Card><Text style={styles.text}>Analyze PDF or image</Text><Pressable onPress={analyze} style={styles.button} disabled={busy}><Text style={styles.buttonText}>{busy?'Working...':'Choose file and analyze'}</Text></Pressable><Text style={styles.text}>{name}</Text></Card>
 <Card><Text style={styles.text}>Result</Text><Text selectable style={styles.text}>{result||'No media task yet.'}</Text></Card></Screen>;
}