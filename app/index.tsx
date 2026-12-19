import React,{useEffect,useRef,useState} from 'react';
import {useRouter} from 'expo-router';
import { Text,TextInput,Pressable,ActivityIndicator,View } from 'react-native';
import { Screen,Heading,Card,styles,Muted } from '../components/Screen';
import { palette } from '../lib/ui';
import { askCompany,runCompanyAction } from '../lib/ai';
import { listMessages } from '../lib/agents';
import { supabase } from '../lib/supabase';
import type { Message } from '../lib/types';
export default function Chat(){
 const router=useRouter();
 const [messages,setMessages]=useState<Message[]>([]),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[err,setErr]=useState('');const sending=useRef(false);
 const refresh=async()=>{try{setMessages(await listMessages());}catch(e){setErr(e instanceof Error?e.message:String(e));}};
 useEffect(()=>{refresh();let channel:any;supabase.auth.getUser().then(({data})=>{if(data.user){channel=supabase.channel('company-messages-'+data.user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'owner_id=eq.'+data.user.id},()=>refresh()).subscribe();}});return()=>{if(channel)supabase.removeChannel(channel);};},[]);
 const send=async()=>{const q=input.trim();if(!q||sending.current)return;sending.current=true;setInput('');setBusy(true);setErr('');
  try{if(q.startsWith('/do ')){const instruction=q.slice(4).trim();if(!instruction)throw new Error('Write the task after /do');const created:any=await runCompanyAction('task.create_and_orchestrate',{title:instruction.slice(0,120),description:instruction});if(!created?.ok||!created.task_id)throw new Error(created?.error??'Backend task could not be created');const executed:any=await runCompanyAction('task.run',{task_id:created.task_id});if(!executed?.ok)throw new Error(executed?.error??'Backend task execution failed');}else{const response:any=await askCompany(q,{screen:'chat'});if(!response?.ok||typeof response.reply!=='string'||!response.reply.trim())throw new Error(response?.error??'AI Company returned an empty reply');}await refresh();}
  catch(e){setErr(e instanceof Error?e.message:String(e));await refresh();}finally{setBusy(false);}
 };
 return <Screen><Heading>Company Command Center</Heading><Muted>Shared room: four specialist AIs read the same conversation and respond in sequence; the Company Leader reads their discussion and gives you one final answer. Use /do only when you want to create and run a backend task.</Muted>
 <Card><Text style={styles.text}>Status: {busy?'Processing request':'Ready'}</Text><Text style={styles.small}>Backend: Supabase Edge Function · Provider secrets remain server-side</Text>
 <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
  <Pressable onPress={()=>router.push('/builder' as any)}><Text style={{color:palette.accent}}>Project Builder</Text></Pressable>
  <Pressable onPress={()=>router.push('/bug-hunter' as any)}><Text style={{color:palette.accent}}>Bug Hunter</Text></Pressable>
  <Pressable onPress={()=>router.push('/self-repair' as any)}><Text style={{color:palette.accent}}>Self Repair</Text></Pressable>
  <Pressable onPress={()=>router.push('/blender' as any)}><Text style={{color:palette.accent}}>Blender</Text></Pressable>
  <Pressable onPress={()=>router.push('/scraper' as any)}><Text style={{color:palette.accent}}>Web Scraper</Text></Pressable>
  <Pressable onPress={()=>router.push('/media' as any)}><Text style={{color:palette.accent}}>Media</Text></Pressable>
  <Pressable onPress={()=>router.push('/modules' as any)}><Text style={{color:palette.accent}}>Cloud modules</Text></Pressable>
  <Pressable onPress={()=>router.push('/audit' as any)}><Text style={{color:palette.accent}}>Security audit</Text></Pressable>
  <Pressable onPress={()=>router.push('/voice' as any)}><Text style={{color:palette.accent}}>Voice</Text></Pressable>
  <Pressable onPress={()=>router.push('/status' as any)}><Text style={{color:palette.accent}}>Integration Health</Text></Pressable>
  <Pressable onPress={()=>router.push('/memory' as any)}><Text style={{color:palette.accent}}>Agent Memory</Text></Pressable>
 </View></Card>
 {messages.map(m=><Card key={m.id}><Text style={{color:m.kind==='user'?palette.accent:palette.green,fontWeight:'700'}}>{m.sender_name??(m.kind==='user'?'You':'Company Agent')}</Text><Text style={styles.text}>{m.content}</Text><Text style={styles.small}>{new Date(m.created_at).toLocaleString()}</Text></Card>)}
 {busy&&<ActivityIndicator color={palette.accent}/>}
 {err?<Text style={{color:palette.red}}>{err}</Text>:null}
 <TextInput value={input} onChangeText={setInput} placeholder="Message AI Company or /do build a..." placeholderTextColor={palette.muted} multiline style={[styles.input,{minHeight:90,textAlignVertical:'top'}]}/>
 <Pressable onPress={send} disabled={busy||!input.trim()} style={[styles.button,{opacity:busy||!input.trim()?0.55:1}]}><Text style={styles.buttonText}>Send to AI Company</Text></Pressable>
 <Pressable onPress={refresh} style={{alignItems:'center',padding:8}}><Text style={{color:palette.accent}}>Refresh conversation</Text></Pressable>
 </Screen>;
}