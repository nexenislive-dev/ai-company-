import React,{useEffect,useState} from 'react';
import { Text,Pressable,TextInput,View } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { listAgents } from '../lib/agents';
import { runCompanyAction } from '../lib/ai';
import type { Agent } from '../lib/types';
import { palette } from '../lib/ui';
export default function Team(){
 const [agents,setAgents]=useState<Agent[]>([]),[name,setName]=useState(''),[sector,setSector]=useState('general'),[error,setError]=useState('');
 const load=()=>listAgents().then(setAgents).catch(e=>setError(String(e)));useEffect(()=>{load();},[]);
 const hire=async()=>{try{await runCompanyAction('agents.create',{name,sector,role:'developer',personality:'Analytical, collaborative and concise'});setName('');load();}catch(e){setError(String(e));}};
 const vote=async(id:string,vote:'retain'|'fire')=>{try{await runCompanyAction('agents.vote',{target_agent_id:id,vote,reason:'Owner review'});load();}catch(e){setError(String(e));}};
 return <Screen><Heading>Agent Organization</Heading><Muted>Manage roles, sectors, performance and agent votes. The owner account is protected from removal.</Muted>
 {agents.map(a=><Card key={a.id}><Text style={styles.text}>{a.name} · {a.role}</Text><Text style={styles.small}>{a.sector} · {a.status} · score {a.score}</Text><Text style={styles.text}>{a.personality}</Text><View style={styles.row}><Pressable onPress={()=>vote(a.id,'retain')} style={[styles.button,{flex:1}]}><Text style={styles.buttonText}>Retain</Text></Pressable><Pressable onPress={()=>vote(a.id,'fire')} style={[styles.button,{flex:1,backgroundColor:palette.red}]}><Text style={styles.buttonText}>Vote to fire</Text></Pressable></View></Card>)}
 <Card><Text style={styles.text}>Hire an agent</Text><TextInput value={name} onChangeText={setName} placeholder="Agent name" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={sector} onChangeText={setSector} placeholder="Sector" placeholderTextColor={palette.muted} style={styles.input}/><Pressable onPress={hire} style={styles.button}><Text style={styles.buttonText}>Create agent</Text></Pressable></Card>
 {error?<Text style={{color:palette.red}}>{error}</Text>:null}</Screen>;
}