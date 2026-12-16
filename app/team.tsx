import React,{useEffect,useState} from 'react';
import { Text,Pressable,TextInput,View } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { listAgents } from '../lib/agents';
import { runCompanyAction } from '../lib/ai';
import type { Agent } from '../lib/types';
import { palette } from '../lib/ui';
import { supabase } from '../lib/supabase';
export default function Team(){
 const [agents,setAgents]=useState<Agent[]>([]),[name,setName]=useState(''),[sector,setSector]=useState('general'),[role,setRole]=useState('developer'),[personality,setPersonality]=useState('Analytical, collaborative and concise'),[error,setError]=useState('');
 const load=()=>listAgents().then(setAgents).catch(e=>setError(String(e)));useEffect(()=>{load();},[]);
 const hire=async()=>{try{await runCompanyAction('agents.create',{name,sector,role,personality});setName('');load();}catch(e){setError(String(e));}};
 const vote=async(id:string,vote:'retain'|'fire')=>{try{const result:any=await runCompanyAction('agents.vote',{target_agent_id:id,vote,reason:'Owner requested performance review'});setError('Committee result: '+result.status);load();}catch(e){setError(String(e));}};
 return <Screen><Heading>Agent Organization</Heading><Muted>Distinct roles, sectors, personalities and performance scores. The owner is protected; the highest-scoring active agent becomes leader.</Muted>
 {agents.map(a=><Card key={a.id}><Text style={styles.text}>{a.name} · {a.role} {a.is_leader?'· COMPANY LEADER':''} {a.is_owner?'· OWNER':''}</Text><Text style={styles.small}>{a.sector} · {a.status} · score {a.score}</Text><Text style={styles.text}>{a.personality}</Text>{!a.is_owner&&a.status!=='fired'?<View style={styles.row}><Pressable onPress={()=>vote(a.id,'retain')} style={[styles.button,{flex:1}]}><Text style={styles.buttonText}>Retain review</Text></Pressable><Pressable onPress={()=>vote(a.id,'fire')} style={[styles.button,{flex:1,backgroundColor:palette.red}]}><Text style={styles.buttonText}>Committee vote</Text></Pressable></View>:null}</Card>)}
 <Card><Text style={styles.text}>Hire an agent</Text><TextInput value={name} onChangeText={setName} placeholder="Agent name" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={sector} onChangeText={setSector} placeholder="Sector" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={role} onChangeText={setRole} placeholder="Role" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={personality} onChangeText={setPersonality} placeholder="Personality" placeholderTextColor={palette.muted} style={styles.input}/><Pressable onPress={hire} style={styles.button}><Text style={styles.buttonText}>Create agent</Text></Pressable></Card>
 {error?<Text style={{color:palette.red}}>{error}</Text>:null}<Pressable onPress={()=>supabase.auth.signOut()}><Text style={{color:palette.accent,textAlign:'center',padding:12}}>Sign out</Text></Pressable></Screen>;
}