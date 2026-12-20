import React,{useEffect,useRef,useState} from 'react';
import {useRouter} from 'expo-router';
import {Text,TextInput,Pressable,ActivityIndicator,View} from 'react-native';
import {Screen,styles} from '../components/Screen';
import {palette} from '../lib/ui';
import {askCompany,runCompanyAction} from '../lib/ai';
import {listMessages} from '../lib/agents';
import {supabase} from '../lib/supabase';
import type {Message} from '../lib/types';

const roleLabel=(name:string,kind:string)=>{
 if(kind==='user')return 'You';
 const n=name.toLowerCase();
 if(n.includes('client'))return 'Client Agent';
 if(n.includes('builder')||n.includes('developer'))return 'Builder Agent';
 if(n.includes('reviewer'))return 'Reviewer Agent';
 if(n.includes('security'))return 'Security Agent';
 if(n.includes('leader'))return 'Company Leader';
 return name||'Company Agent';
};
export default function Chat(){
 const router=useRouter();
 const [messages,setMessages]=useState<Message[]>([]);
 const [input,setInput]=useState('');
 const [busy,setBusy]=useState(false);
 const [err,setErr]=useState('');
 const sending=useRef(false);
 const refresh=async()=>{try{setMessages(await listMessages());}catch(e){setErr(e instanceof Error?e.message:String(e));}};
 useEffect(()=>{
  void refresh();let channel:any;
  supabase.auth.getUser().then(({data})=>{
   if(data.user)channel=supabase.channel('company-messages-'+data.user.id)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'owner_id=eq.'+data.user.id},()=>{void refresh();}).subscribe();
  });
  return()=>{if(channel)void supabase.removeChannel(channel);};
 },[]);
 const send=async()=>{
  const q=input.trim();if(!q||sending.current)return;
  sending.current=true;setInput('');setBusy(true);setErr('');
  try{
   if(q.startsWith('/do ')){
    const instruction=q.slice(4).trim();if(!instruction)throw new Error('Write the task after /do');
    const created:any=await runCompanyAction('task.create_and_orchestrate',{title:instruction.slice(0,120),description:instruction});
    if(!created?.ok||!created.task_id)throw new Error(created?.error??'Backend task could not be created');
    const executed:any=await runCompanyAction('task.run',{task_id:created.task_id});
    if(!executed?.ok)throw new Error(executed?.error??'Backend task execution failed');
   }else{
    const response:any=await askCompany(q,{screen:'chat'});
    if(!response?.ok||typeof response.reply!=='string'||!response.reply.trim())throw new Error(response?.error??'AI Company returned an empty reply');
   }
   await refresh();
  }catch(e){setErr(e instanceof Error?e.message:String(e));await refresh();}
  finally{setBusy(false);sending.current=false;}
 };
 const visible=messages.filter(m=>m.room_id==='company');
 return <Screen style={{paddingHorizontal:14,paddingTop:10,gap:10}}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingBottom:8,borderBottomWidth:1,borderBottomColor:palette.line}}>
   <View><Text style={{color:palette.text,fontSize:21,fontWeight:'800'}}>AI Company</Text><Text style={{color:palette.muted,fontSize:12}}>5-agent shared conversation</Text></View>
   <Pressable onPress={()=>router.push('/self-repair' as any)} style={{borderWidth:1,borderColor:palette.line,borderRadius:20,paddingHorizontal:13,paddingVertical:9}}><Text style={{color:palette.accent,fontWeight:'700'}}>Self Repair</Text></Pressable>
  </View>
  <View style={{alignItems:'center',paddingVertical:5}}>
   <Text style={{color:palette.muted,fontSize:12}}>You + Client + Builder + Reviewer + Security + Company Leader</Text>
  </View>
  {visible.length===0&&!busy?<View style={{flex:1,minHeight:300,justifyContent:'center',alignItems:'center',paddingHorizontal:20}}>
   <Text style={{fontSize:30,fontWeight:'800',color:palette.text,textAlign:'center'}}>What can we build today?</Text>
   <Text style={{color:palette.muted,textAlign:'center',marginTop:10,lineHeight:21}}>Send one message. All four specialists discuss it here, then Company Leader gives the final answer.</Text>
  </View>:null}
  {visible.map(m=>{
   const user=m.kind==='user';
   const label=roleLabel(m.sender_name??'',m.kind);
   const leader=label==='Company Leader';
   return <View key={m.id} style={{alignSelf:user?'flex-end':'stretch',maxWidth:user?'88%':'100%',backgroundColor:user?palette.panel2:leader?'#172B2B':palette.panel,borderColor:leader?palette.green:palette.line,borderWidth:1,borderRadius:16,padding:13,gap:7}}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}}>
     <Text style={{color:user?palette.accent:leader?palette.green:palette.text,fontWeight:'800',fontSize:13}}>{label}</Text>
     <Text style={{color:palette.muted,fontSize:10}}>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</Text>
    </View>
    <Text selectable style={{color:palette.text,fontSize:15,lineHeight:22}}>{m.content}</Text>
   </View>;
  })}
  {busy?<View style={{backgroundColor:palette.panel,borderRadius:14,padding:14,flexDirection:'row',alignItems:'center',gap:10}}>
   <ActivityIndicator color={palette.accent}/><Text style={{color:palette.muted,flex:1}}>Four specialists are discussing. Company Leader will answer next…</Text>
  </View>:null}
  {err?<Text style={{color:palette.red}}>{err}</Text>:null}
  <View style={{backgroundColor:palette.panel,borderWidth:1,borderColor:palette.line,borderRadius:20,padding:9,gap:7}}>
   <TextInput value={input} onChangeText={setInput} placeholder="Message AI Company…" placeholderTextColor={palette.muted} multiline style={{color:palette.text,minHeight:48,maxHeight:140,paddingHorizontal:8,paddingTop:8,textAlignVertical:'top'}}/>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
    <Pressable onPress={()=>router.push('/self-repair' as any)}><Text style={{color:palette.muted,fontSize:12}}>Open Self Repair</Text></Pressable>
    <Pressable onPress={send} disabled={busy||!input.trim()} style={{backgroundColor:palette.accent,borderRadius:18,paddingHorizontal:20,paddingVertical:10,opacity:busy||!input.trim()?0.45:1}}>
     <Text style={{color:'#fff',fontWeight:'800'}}> {busy?'Working…':'Send'} </Text>
    </Pressable>
   </View>
  </View>
  <Text style={{color:palette.muted,fontSize:11,textAlign:'center'}}>Normal message = group chat · /do = create and run a backend task</Text>
 </Screen>;
}
