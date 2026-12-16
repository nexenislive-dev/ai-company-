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
 const [tasks,setTasks]=useState<CompanyTask[]>([]),[artifacts,setArtifacts]=useState<any[]>([]),[title,setTitle]=useState(''),[desc,setDesc]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[runningTask,setRunningTask]=useState('');
 const load=()=>listTasks().then(setTasks).catch(e=>setError(String(e)));const loadArtifacts=async()=>{try{const r:any=await runCompanyAction('artifacts.list');setArtifacts((r.artifacts??[]).filter((a:any)=>a.kind==='task_source_zip'));}catch{}};useEffect(()=>{load();loadArtifacts();},[]);
 const runTask=async(id:string)=>{setRunningTask(id);setError('');try{const r:any=await runCompanyAction('task.run',{task_id:id});if(!r.ok)throw new Error(r.error??'Task execution failed');await load();await loadArtifacts();}catch(e){setError(e instanceof Error?e.message:String(e));await load();}finally{setRunningTask('');}};
 const add=async()=>{if(!title.trim())return;setBusy(true);setError('');try{await createAutonomousTask(title.trim(),desc);setTitle('');setDesc('');await load();await loadArtifacts();}catch(e){setError(String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Autonomous Task Board</Heading><Muted>Queue work and track status. Tasks can be executed on demand by Supabase Edge Functions. This is not a continuous background worker; keep the app open while a task runs.</Muted>
 <Card><TextInput value={title} onChangeText={setTitle} placeholder="Task title" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={desc} onChangeText={setDesc} placeholder="Detailed requirements" placeholderTextColor={palette.muted} multiline style={[styles.input,{minHeight:80}]}/><Pressable style={styles.button} onPress={add} disabled={busy}><Text style={styles.buttonText}>{busy?'Creating plan...':'Create and dispatch task'}</Text></Pressable></Card>
 {tasks.map(t=><Card key={t.id}><Text style={styles.text}>{t.title}</Text><Text style={styles.small}>{t.status.toUpperCase()}</Text><Text style={styles.text}>{t.description}</Text>{t.result?<Text style={styles.text}>{t.result}</Text>:null}{t.status!=='completed'&&t.status!=='running'?<Pressable style={styles.button} onPress={()=>runTask(t.id)} disabled={!!runningTask||busy}><Text style={styles.buttonText}>{runningTask===t.id?'Executing on Supabase...':'Run task on Supabase'}</Text></Pressable>:null}{t.status==='running'?<Text style={styles.small}>Task is currently running.</Text>:null}</Card>)}}
 {artifacts.length?<Card><Text style={styles.text}>Generated project ZIPs</Text>{artifacts.map(a=><Pressable key={a.id} onPress={async()=>{try{const r:any=await runCompanyAction('artifacts.download',{artifact_id:a.id});if(r.url)await Linking.openURL(r.url);}catch(e){setError(String(e));}}}><Text style={{color:palette.accent}}>{a.name} · {a.size_bytes} bytes</Text></Pressable>)}</Card>:null}{error?<Text style={{color:palette.red}}>{error}</Text>:null}</Screen>;
}