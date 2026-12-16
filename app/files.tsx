import React,{useEffect,useState} from 'react';
import {Text,Pressable,Alert} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {supabase,supabaseConfigured} from '../lib/supabase';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
type Backup={id:string;storage_path:string;size_bytes:number;created_at:string};
export default function Files(){
 const [status,setStatus]=useState('No file selected'),[backups,setBackups]=useState<Backup[]>([]),[busy,setBusy]=useState(false);
 const load=async()=>{try{const r:any=await runCompanyAction('backup.list');setBackups(r.backups??[]);}catch(e){setStatus(e instanceof Error?e.message:String(e));}};
 useEffect(()=>{load();},[]);
 const pick=async()=>{const r=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true});if(r.canceled)return;const f=r.assets[0];setStatus('Uploading '+f.name+'...');try{const response=await fetch(f.uri);const blob=await response.blob();const {data:user}=await supabase.auth.getUser();if(!user.user)throw new Error('Sign in required');const path=user.user.id+'/'+Date.now()+'-'+f.name;const {error}=await supabase.storage.from('company-files').upload(path,blob,{contentType:f.mimeType??'application/octet-stream',upsert:false});if(error)throw error;setStatus('Uploaded: '+f.name);}catch(e){setStatus(e instanceof Error?e.message:String(e));}};
 const backup=async()=>{setBusy(true);setStatus('Creating secure database snapshot...');try{const r:any=await runCompanyAction('backup.create');setStatus('Backup created: '+r.backup.id);await load();}catch(e){setStatus(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const restore=(id:string)=>Alert.alert('Restore backup?','This replaces the current agents, messages, tasks, votes and memories with the selected snapshot.',[{text:'Cancel',style:'cancel'},{text:'Restore',style:'destructive',onPress:async()=>{setBusy(true);try{const r:any=await runCompanyAction('backup.restore',{backup_id:id});setStatus(r.ok?'Backup restored.':JSON.stringify(r));}catch(e){setStatus(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}}]);
 return <Screen><Heading>Cloud Files & Backup</Heading><Muted>Private owner-scoped Supabase Storage. Daily backups are created by the separate worker when deployed.</Muted>
 <Card><Text style={styles.text}>Storage connection: {supabaseConfigured?'Configured':'Missing environment variables'}</Text><Pressable style={styles.button} onPress={pick}><Text style={styles.buttonText}>Choose and upload file</Text></Pressable><Text style={styles.text}>{status}</Text></Card>
 <Card><Text style={styles.text}>Backup & time machine</Text><Pressable style={styles.button} onPress={backup} disabled={busy}><Text style={styles.buttonText}>{busy?'Working...':'Create backup now'}</Text></Pressable><Pressable onPress={load}><Text style={{color:palette.accent}}>Refresh backup history</Text></Pressable>{backups.map(b=><Card key={b.id}><Text style={styles.text}>{new Date(b.created_at).toLocaleString()}</Text><Text style={styles.small}>{b.size_bytes} bytes · {b.id}</Text><Pressable style={[styles.button,{backgroundColor:palette.red}]} onPress={()=>restore(b.id)} disabled={busy}><Text style={styles.buttonText}>Restore this snapshot</Text></Pressable></Card>)}</Card>
 </Screen>;
}