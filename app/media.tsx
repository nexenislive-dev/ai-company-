import React,{useState} from 'react';
import {Text,Pressable,ScrollView} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
export default function Media(){
 const [name,setName]=useState(''),[result,setResult]=useState(''),[busy,setBusy]=useState(false);
 const analyze=async()=>{const pick=await DocumentPicker.getDocumentAsync({type:['application/pdf','image/*'],copyToCacheDirectory:true});if(pick.canceled)return;const file=pick.assets[0];setName(file.name);setBusy(true);setResult('Reading file and sending to Gemini Vision...');
  try{const base64=await FileSystem.readAsStringAsync(file.uri,{encoding:FileSystem.EncodingType.Base64});const response:any=await runCompanyAction('media.analyze',{filename:file.name,mime_type:file.mimeType??'application/octet-stream',base64});setResult(response.output??'No analysis returned');}
  catch(e){setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}
 };
 return <Screen><Heading>PDF & Image Intelligence</Heading><Muted>Upload a PDF or image for Gemini Vision analysis. File bytes are sent to the authenticated backend; maximum 10MB.</Muted><Card><Pressable onPress={analyze} style={styles.button} disabled={busy}><Text style={styles.buttonText}>{busy?'Analyzing...':'Choose PDF / Image and Analyze'}</Text></Pressable><Text style={styles.text}>{name}</Text></Card><Card><Text style={styles.text}>Analysis</Text><Text selectable style={styles.text}>{result||'No file analyzed yet.'}</Text></Card></Screen>;
}