import React,{useEffect,useRef,useState} from 'react';
import {Text,TextInput,Pressable,ActivityIndicator,View} from 'react-native';
import {Screen} from '../components/Screen';
import {palette} from '../lib/ui';
import {askCompany,runCompanyAction} from '../lib/ai';
import {listMessages,postMessage} from '../lib/agents';
import {supabase} from '../lib/supabase';
import type {Message} from '../lib/types';

const errorText=(value:unknown):string=>{
 if(value instanceof Error)return value.message;
 if(typeof value==='string')return value;
 if(value&&typeof value==='object'){
  const e=value as any;
  const parts=[e.message,e.error,e.details,e.hint,e.code].filter(v=>typeof v==='string'&&v.trim());
  if(parts.length)return parts.join(' · ').slice(0,1600);
  try{return JSON.stringify(value,null,2).slice(0,1600);}catch{}
 }
 return String(value??'Unknown error');
};
const roleLabel=(name:string,kind:string)=>{
 if(kind==='user')return 'You';
 const n=name.toLowerCase();
 if(n.includes('client'))return 'Client Agent';
 if(n.includes('builder')||n.includes('developer'))return 'Builder Agent';
 if(n.includes('reviewer'))return 'Reviewer Agent';
 if(n.includes('security'))return 'Security Agent';
 if(n.includes('leader'))return 'Company Leader';
 if(n.includes('repair'))return 'Self Repair';
 return name||'Company Agent';
};
export default function Chat(){
 const [messages,setMessages]=useState<Message[]>([]);
 const [input,setInput]=useState('');
 const [repairMode,setRepairMode]=useState(false);
 const [repairPath,setRepairPath]=useState('');
 const [repairError,setRepairError]=useState('');
 const [repairCode,setRepairCode]=useState('');
 const [chatBusy,setChatBusy]=useState(false);
 const [repairBusy,setRepairBusy]=useState(false);
 const [err,setErr]=useState('');
 const sending=useRef(false);
 const repairing=useRef(false);
 const refresh=async()=>{try{setMessages(await listMessages());}catch(e){setErr(errorText(e));}};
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
  sending.current=true;setChatBusy(true);setErr('');
  try{
   if(q.startsWith('/do ')){
    const instruction=q.slice(4).trim();if(!instruction)throw new Error('Write the task after /do');
    await postMessage(q,'user');
    const created:any=await runCompanyAction('task.create_and_orchestrate',{title:instruction.slice(0,120),description:instruction});
    if(!created?.ok||!created.task_id)throw new Error(created?.error??'Backend task could not be queued');
    await postMessage('Background task queued: '+instruction+'\\nTask ID: '+created.task_id+'\\nThe worker will post progress and its result in this chat when it is online.','agent');
   }else{
    const response:any=await askCompany(q,{screen:'chat'});
    if(!response?.ok||typeof response.reply!=='string'||!response.reply.trim())throw new Error(response?.error??'AI Company returned an empty reply');
   }
   setInput('');await refresh();
  }catch(e){setErr(e instanceof Error?e.message:String(e));await refresh();}
  finally{setChatBusy(false);sending.current=false;}
 };
 const repair=async()=>{
  if(repairing.current||!repairPath.trim()||!repairError.trim()||!repairCode.trim())return;
  repairing.current=true;setRepairBusy(true);setErr('');
  const request='Please repair this file in our shared chat. File: '+repairPath.trim()+'\nError: '+repairError.trim();
  try{
   await postMessage(request,'user');
   const result:any=await runCompanyAction('repair.suggest',{file_path:repairPath.trim(),source_code:repairCode,error_log:repairError});
   if(!result?.ok)throw new Error(result?.error??'Self Repair could not produce a safe patch');
   const summary='Self Repair diagnosis: '+result.diagnosis+'\nRoot cause: '+result.root_cause+'\nIndependent review: '+(result.review?.approved?'Approved for manual review':'Rejected')+' ('+(result.review?.severity??'unknown')+')\n'+(result.review?.summary??'')+'\nTests executed: No. Manual approval is required before applying.\nSuggested tests: '+(result.tests??[]).join('; ')+'\nRisks: '+(result.risks??[]).join('; ')+'\nRepair ZIP: '+(result.url??'not available');
   await postMessage(summary,'agent');
   setRepairMode(false);setRepairCode('');setRepairError('');setRepairPath('');
   await refresh();
  }catch(e){setErr(e instanceof Error?e.message:String(e));await refresh();}
  finally{setRepairBusy(false);repairing.current=false;}
 };
 const visible=messages.filter(m=>m.room_id==='company');
 return <Screen style={{paddingHorizontal:14,paddingTop:10,gap:12}}>
  <View style={{paddingBottom:10,borderBottomWidth:1,borderBottomColor:palette.line}}>
   <Text style={{color:palette.text,fontSize:23,fontWeight:'800'}}>AI Company</Text>
   <Text style={{color:palette.muted,fontSize:12}}>One shared chat · 5 AI participants</Text>
  </View>
  <Text style={{color:palette.muted,fontSize:11,textAlign:'center'}}>You + Client + Builder + Reviewer + Security + Company Leader</Text>
  {visible.length===0&&!chatBusy&&!repairBusy?<View style={{minHeight:300,justifyContent:'center',alignItems:'center',paddingHorizontal:18}}>
   <Text style={{fontSize:30,fontWeight:'800',color:palette.text,textAlign:'center'}}>What can we build today?</Text>
   <Text style={{color:palette.muted,textAlign:'center',marginTop:10,lineHeight:22}}>Ask anything, build something, or repair code. The agents respond together in this conversation.</Text>
  </View>:null}
  {visible.map(m=>{
   const user=m.kind==='user';const label=roleLabel(m.sender_name??'',m.kind);const leader=label==='Company Leader';
   return <View key={m.id} style={{alignSelf:user?'flex-end':'stretch',maxWidth:user?'90%':'100%',backgroundColor:user?palette.panel2:leader?'#172B2B':palette.panel,borderColor:leader?palette.green:palette.line,borderWidth:1,borderRadius:18,padding:14,gap:7}}>
    <Text style={{color:user?palette.accent:leader?palette.green:palette.text,fontWeight:'800',fontSize:13}}>{label}</Text>
    <Text selectable style={{color:palette.text,fontSize:15,lineHeight:23}}>{m.content}</Text>
    <Text style={{color:palette.muted,fontSize:10,alignSelf:'flex-end'}}>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</Text>
   </View>;
  })}
  {chatBusy||repairBusy?<View style={{backgroundColor:palette.panel,borderRadius:14,padding:14,flexDirection:'row',alignItems:'center',gap:10}}><ActivityIndicator color={palette.accent}/><Text style={{color:palette.muted,flex:1}}>{repairBusy?'Self Repair is working…':'AI Company is replying…'}</Text></View>:null}
  {err?<Text style={{color:palette.red}}>{err}</Text>:null}
  <View style={{backgroundColor:palette.panel,borderWidth:1,borderColor:palette.line,borderRadius:22,padding:11,gap:9}}>
   {repairMode?<View style={{gap:6}}>
    <Text style={{color:palette.accent,fontWeight:'800'}}>Repair code · inside this chat</Text>
    <TextInput value={repairPath} onChangeText={setRepairPath} placeholder="File path (e.g. src/app.ts)" placeholderTextColor={palette.muted} style={{color:palette.text,backgroundColor:palette.panel2,borderRadius:12,padding:12}}/>
    <TextInput value={repairError} onChangeText={setRepairError} placeholder="Paste error or failing test output" placeholderTextColor={palette.muted} multiline style={{color:palette.text,backgroundColor:palette.panel2,borderRadius:12,padding:12,minHeight:65,textAlignVertical:'top'}}/>
    <TextInput value={repairCode} onChangeText={setRepairCode} placeholder="Paste complete source file" placeholderTextColor={palette.muted} multiline autoCapitalize="none" style={{color:palette.text,backgroundColor:palette.panel2,borderRadius:12,padding:12,minHeight:125,textAlignVertical:'top',fontFamily:'monospace'}}/>
   </View>:null}
   <TextInput value={input} onChangeText={setInput} placeholder="Message AI Company…" placeholderTextColor={palette.muted} multiline style={{color:palette.text,minHeight:54,maxHeight:150,paddingHorizontal:8,paddingTop:8,textAlignVertical:'top',fontSize:16}}/>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}>
    <Pressable onPress={()=>setRepairMode(v=>!v)} style={{borderWidth:1,borderColor:palette.line,borderRadius:16,paddingHorizontal:12,paddingVertical:9}}>
     <Text style={{color:palette.accent,fontSize:12,fontWeight:'700'}}>{repairMode?'Close repair':'＋ Repair code'}</Text>
    </Pressable>
    <Pressable onPress={repairMode?repair:send} disabled={repairMode?(repairBusy||!repairPath.trim()||!repairError.trim()||!repairCode.trim()):(chatBusy||!input.trim())} style={{backgroundColor:palette.accent,borderRadius:18,paddingHorizontal:22,paddingVertical:11,opacity:(repairMode?repairBusy:chatBusy)?0.5:1}}>
     <Text style={{color:'#fff',fontWeight:'800'}}>{repairMode?(repairBusy?'Repairing…':'Repair'):(chatBusy?'Sending…':'Send')}</Text>
    </Pressable>
   </View>
  </View>
  <Text style={{color:palette.muted,fontSize:11,textAlign:'center'}}>Chat and Self Repair have separate activity states. /do queues background work.</Text>
 </Screen>;
}
