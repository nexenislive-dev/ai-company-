import React,{useEffect,useState} from 'react';
import { Text,View } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { listAgents,listTasks } from '../lib/agents';
import type { Agent,CompanyTask } from '../lib/types';
import { palette } from '../lib/ui';
export default function Analytics(){
 const [agents,setAgents]=useState<Agent[]>([]),[tasks,setTasks]=useState<CompanyTask[]>([]);
 useEffect(()=>{listAgents().then(setAgents).catch(()=>{});listTasks().then(setTasks).catch(()=>{});},[]);
 const done=tasks.filter(t=>t.status==='completed').length;
 return <Screen><Heading>Company Analytics</Heading><Muted>Live counts from owner-scoped Supabase records; not synthetic demo values.</Muted><View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}><Card><Text style={styles.text}>Agents</Text><Text style={{fontSize:28,color:palette.accent,fontWeight:'800'}}>{agents.length}</Text></Card><Card><Text style={styles.text}>Tasks</Text><Text style={{fontSize:28,color:palette.accent,fontWeight:'800'}}>{tasks.length}</Text></Card><Card><Text style={styles.text}>Completed</Text><Text style={{fontSize:28,color:palette.green,fontWeight:'800'}}>{done}</Text></Card></View>{agents.map(a=><Card key={a.id}><Text style={styles.text}>{a.name} · {a.score} score</Text><View style={{height:8,backgroundColor:palette.panel2,borderRadius:8,overflow:'hidden'}}><View style={{height:8,width:(Math.max(0,Math.min(100,a.score))+'%') as `${number}%`,backgroundColor:palette.accent}}/></View></Card>)}</Screen>;
}