import React,{useEffect,useState} from 'react';
import { Text,TextInput,Pressable } from 'react-native';
import * as Linking from 'expo-linking';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { listTasks } from '../lib/agents';
import { createAutonomousTask } from '../lib/orchestrator';
import type { CompanyTask } from '../lib/types';
import { palette } from '../lib/ui';
import { runCompanyAction } from '../lib/ai';
export default function Tasks(){
 const [tasks,setTasks]=useState<CompanyTask[]>([]),[artifacts,setArtifacts]=useState<any[]>([]),[title,setTitle]=useState(''),[desc,setDesc]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=()=>listTasks().then(setTasks).catch(e=>setError(String(e)));const loadArtifacts=async()=>{try{const r:any=await runCompanyAction('artifacts.list');setArtifacts((r.artifacts??[]).filter((a:any)=>a.kind==='task_source_zip'));}catch{}};useEffect(()=>{load();loadArtifacts();},[]);
 const add=async()=>{if(!title.trim())return;setBusy(true);setError('');try{await createAutonomousTask(title.trim(),desc);setTitle('');setDesc('');await load();await loadArtifacts();}catch(e){setError(String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Autonomous Task Board</Heading><Muted>Queue work and track status. Plans are generated; continuous background execution still needs a deployed worker service.</Muted>
 <Card><TextInput value={title} onChangeText={setTitle} placeholder="Task title" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={desc} onChangeText={setDesc} placeholder="Detailed requirements" placeholderTextColor={palette.muted} multiline style={[styles.input,{minHeight:80}]}/><Pressable style={styles.button} onPress={add} disabled={busy}><Text style={styles.buttonText}>{busy?'Creating plan...':'Create and dispatch task'}</Text></Pressable></Card>
 {tasks.map(t=><Card key={t.id}><Text style={styles.text}>{t.title}</Text><Text style={styles.small}>{t.status.toUpperCase()}</Text><Text style={styles.text}>{t.description}</Text>{t.result?<Text style={styles.text}>{t.result}</Text>:null}</Card>)}
 {artifacts.length?<Card><Text style={styles.text}>Generated project ZIPs</Text>{artifacts.map(a=><Pressable key={a.id} onPress={async()=>{try{const r:any=await runCompanyAction('artifacts.download',{artifact_id:a.id});if(r.url)await Linking.openURL(r.url);}catch(e){setError(String(e));}}}><Text style={{color:palette.accent}}>{a.name} · {a.size_bytes} bytes</Text></Pressable>)}</Card>:null}{error?<Text style={{color:palette.red}}>{error}</Text>:null}</Screen>;
}