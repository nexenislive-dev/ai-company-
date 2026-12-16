import React,{useState} from 'react';
import { Text,Pressable,TextInput } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { supabase,supabaseConfigured } from '../lib/supabase';
import { palette } from '../lib/ui';
export default function Files(){
 const [status,setStatus]=useState('No file selected');
 const pick=async()=>{const r=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true});if(r.canceled)return;const f=r.assets[0];setStatus('Selected '+f.name+' ('+f.size+' bytes). Upload is supported when Storage policies are configured.');try{const response=await fetch(f.uri);const blob=await response.blob();const {error}=await supabase.storage.from('company-files').upload(Date.now()+'-'+f.name,blob,{contentType:f.mimeType??'application/octet-stream',upsert:false});if(error)throw error;setStatus('Uploaded: '+f.name);}catch(e){setStatus(String(e));}};
 return <Screen><Heading>Cloud Files & Backup</Heading><Muted>Files are stored in Supabase Storage, not the phone's permanent app directory.</Muted><Card><Text style={styles.text}>Storage connection: {supabaseConfigured?'Configured':'Missing environment variables'}</Text><Pressable style={styles.button} onPress={pick}><Text style={styles.buttonText}>Choose and upload file</Text></Pressable><Text style={styles.text}>{status}</Text></Card><Card><Text style={styles.text}>Backup / rollback</Text><Text style={styles.small}>Database snapshots and restore actions are not enabled until the backup Edge Function and Storage policies are deployed.</Text></Card></Screen>;
}