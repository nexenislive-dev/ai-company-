import React,{useState} from 'react';
import { Text,Pressable } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { supabase,supabaseConfigured } from '../lib/supabase';
import { palette } from '../lib/ui';
export default function Files(){
 const [status,setStatus]=useState('No file selected');
 const pick=async()=>{const r=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true});if(r.canceled)return;const f=r.assets[0];setStatus('Uploading '+f.name+'...');try{const response=await fetch(f.uri);const blob=await response.blob();const {data:user}=await supabase.auth.getUser();if(!user.user)throw new Error('Sign in required');const path=user.user.id+'/'+Date.now()+'-'+f.name;const {error}=await supabase.storage.from('company-files').upload(path,blob,{contentType:f.mimeType??'application/octet-stream',upsert:false});if(error)throw error;setStatus('Uploaded: '+f.name);}catch(e){setStatus(e instanceof Error?e.message:String(e));}};
 return <Screen><Heading>Cloud Files & Backup</Heading><Muted>Files are stored in owner-scoped Supabase Storage.</Muted><Card><Text style={styles.text}>Storage connection: {supabaseConfigured?'Configured':'Missing environment variables'}</Text><Pressable style={styles.button} onPress={pick}><Text style={styles.buttonText}>Choose and upload file</Text></Pressable><Text style={styles.text}>{status}</Text></Card><Card><Text style={styles.text}>Backup / rollback</Text><Text style={styles.small}>Snapshots and restore actions remain disabled until a scheduled backup worker is deployed.</Text></Card></Screen>;
}