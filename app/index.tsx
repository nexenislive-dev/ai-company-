import React,{useEffect,useState} from 'react';
import { View,Text,TextInput,Pressable,ActivityIndicator } from 'react-native';
import { Screen,Heading,Card,styles,Muted } from '../components/Screen';
import { palette } from '../lib/ui';
import { askCompany } from '../lib/ai';
import { listMessages,postMessage } from '../lib/agents';
import type { Message } from '../lib/types';
export default function Chat(){
 const [messages,setMessages]=useState<Message[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState('');
 const refresh=async()=>{try{setMessages(await listMessages());}catch(e){setErr(e instanceof Error?e.message:String(e));}};
 useEffect(()=>{refresh();},[]);
 const send=async()=>{const q=input.trim();if(!q||busy)return;setInput('');setBusy(true);setErr('');
  try{await postMessage(q,'user');const r=await askCompany(q,{screen:'chat',agents:['Client Agent','Developer','Reviewer','Security']});await postMessage(r.reply,'agent');await refresh();}
  catch(e){setErr(e instanceof Error?e.message:String(e));await refresh();}finally{setBusy(false);}
 };
 return <Screen><Heading>Company Command Center</Heading><Muted>Client Agent is your first point of contact. Send a goal; the backend coordinates the configured AI providers.</Muted>
 <Card><Text style={styles.text}>Status: {busy?'Processing request':'Ready'}</Text><Text style={styles.small}>Backend: Supabase Edge Function · Secrets stay server-side</Text></Card>
 {messages.map(m=><Card key={m.id}><Text style={{color:m.kind==='user'?palette.accent:palette.green,fontWeight:'700'}}>{m.sender_name??(m.kind==='user'?'You':'Company Agent')}</Text><Text style={styles.text}>{m.content}</Text><Text style={styles.small}>{new Date(m.created_at).toLocaleString()}</Text></Card>)}
 {busy&&<ActivityIndicator color={palette.accent}/>}
 {err?<Text style={{color:palette.red}}>{err}</Text>:null}
 <TextInput value={input} onChangeText={setInput} placeholder="Describe the product or task..." placeholderTextColor={palette.muted} multiline style={[styles.input,{minHeight:90,textAlignVertical:'top'}]}/>
 <Pressable onPress={send} style={styles.button}><Text style={styles.buttonText}>Send to AI Company</Text></Pressable>
 <Pressable onPress={refresh} style={{alignItems:'center',padding:8}}><Text style={{color:palette.accent}}>Refresh conversation</Text></Pressable>
 </Screen>;
}