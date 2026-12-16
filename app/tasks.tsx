import React,{useEffect,useState} from 'react';
import { Text,TextInput,Pressable } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { createTask,listTasks } from '../lib/agents';
import { createAutonomousTask } from '../lib/orchestrator';
import type { CompanyTask } from '../lib/types';
import { palette } from '../lib/ui';
export default function Tasks(){
 const [tasks,setTasks]=useState<CompanyTask[]>([]),[title,setTitle]=useState(''),[desc,setDesc]=useState(''),[error,setError]=useState('');
 const load=()=>listTasks().then(setTasks).catch(e=>setError(String(e)));useEffect(()=>{load();},[]);
 const add=async()=>{try{const task=await createTask(title,desc);setTitle('');setDesc('');setTasks([task,...tasks]);await createAutonomousTask(task.title,task.description);}catch(e){setError(String(e));}};
 return <Screen><Heading>Autonomous Task Board</Heading><Muted>Queue work and track status. A persistent worker must be deployed separately to execute queued tasks continuously.</Muted>
 <Card><TextInput value={title} onChangeText={setTitle} placeholder="Task title" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={desc} onChangeText={setDesc} placeholder="Detailed requirements" placeholderTextColor={palette.muted} multiline style={[styles.input,{minHeight:80}]}/><Pressable style={styles.button} onPress={add}><Text style={styles.buttonText}>Create and dispatch task</Text></Pressable></Card>
 {tasks.map(t=><Card key={t.id}><Text style={styles.text}>{t.title}</Text><Text style={styles.small}>{t.status.toUpperCase()}</Text><Text style={styles.text}>{t.description}</Text>{t.result?<Text style={styles.text}>{t.result}</Text>:null}</Card>)}
 {error?<Text style={{color:palette.red}}>{error}</Text>:null}</Screen>;
}