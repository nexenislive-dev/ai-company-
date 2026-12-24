import React,{useEffect,useRef,useState} from 'react';
import {router} from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {Alert,Text,TextInput,Pressable,ActivityIndicator,View,ScrollView,KeyboardAvoidingView,Image,Platform,NativeModules,PermissionsAndroid,AppState} from 'react-native';
import {Screen} from '../components/Screen';
import Voice from './voice';
import {ChatMarkdown} from '../components/ChatMarkdown';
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
 if(n.includes('leader'))return 'Team';
 if(n.includes('repair'))return 'Self Repair';
 return name||'Company Agent';
};
export default function Chat(){
 const [messages,setMessages]=useState<Message[]>([]);
 const [input,setInput]=useState('');
 const [attachment,setAttachment]=useState<DocumentPicker.DocumentPickerAsset|null>(null);
 const [attachmentStatus,setAttachmentStatus]=useState('');
 const [repairMode,setRepairMode]=useState(false);
 const [repairPath,setRepairPath]=useState('');
 const [repairError,setRepairError]=useState('');
 const [repairCode,setRepairCode]=useState('');
 const [chatBusy,setChatBusy]=useState(false);
 const [voiceOpen,setVoiceOpen]=useState(false);
 const [repairBusy,setRepairBusy]=useState(false);
 const [err,setErr]=useState('');
 const [repairPrNumber,setRepairPrNumber]=useState<number|null>(null);
 const [repairCi,setRepairCi]=useState('');
 const [repairCiDetails,setRepairCiDetails]=useState<string[]>([]);
 const [repairCiBusy,setRepairCiBusy]=useState(false);
 const [apkAuditJobId,setApkAuditJobId]=useState<string|null>(null);
 const [apkAuditStatus,setApkAuditStatus]=useState('');
 const [apkAuditReport,setApkAuditReport]=useState('');
 const [apkAuditBusy,setApkAuditBusy]=useState(false);
 const [wakeEnabled,setWakeEnabled]=useState(false);
 const [wakeBusy,setWakeBusy]=useState(false);
 const [accessibilityEnabled,setAccessibilityEnabled]=useState(false);
 const [providerBusy,setProviderBusy]=useState(false);
 const [providerReport,setProviderReport]=useState<string[]>([]);
 const sending=useRef(false);
 const scrollRef=useRef<ScrollView>(null);
 const repairing=useRef(false);
 const refresh=async()=>{try{setMessages(await listMessages());}catch(e){setErr(errorText(e));}};
 useEffect(()=>{
  if(Platform.OS==='android'&&NativeModules.JarvisWake?.isRunning){NativeModules.JarvisWake.isRunning().then(async(running:boolean)=>{setWakeEnabled(running);if(!running&&NativeModules.JarvisWake?.resumeIfEnabled){const resumed=await NativeModules.JarvisWake.resumeIfEnabled();setWakeEnabled(!!resumed);}}).catch(()=>{});}
  if(Platform.OS==='android'&&NativeModules.JarvisWake?.isAccessibilityEnabled){NativeModules.JarvisWake.isAccessibilityEnabled().then(setAccessibilityEnabled).catch(()=>{});}
  const appState=AppState.addEventListener('change',state=>{if(state==='active'&&Platform.OS==='android'&&NativeModules.JarvisWake?.isRunning){NativeModules.JarvisWake.isRunning().then(setWakeEnabled).catch(()=>{});NativeModules.JarvisWake.isAccessibilityEnabled().then(setAccessibilityEnabled).catch(()=>{});}});
  void refresh();let channel:any;
  supabase.auth.getUser().then(({data})=>{
   if(data.user)channel=supabase.channel('company-messages-'+data.user.id)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'owner_id=eq.'+data.user.id},()=>{void refresh();}).subscribe();
  });
  return()=>{appState.remove();if(channel)void supabase.removeChannel(channel);};
 },[]);
 const chooseAttachment=async()=>{
  try{
   const picked=await DocumentPicker.getDocumentAsync({type:'*/*',copyToCacheDirectory:true,multiple:false});
   if(picked.canceled)return;
   const file=picked.assets[0];
   if(file.size&&file.size>50*1024*1024)throw new Error('File exceeds the 50MB upload limit.');
   setAttachment(file);setAttachmentStatus(file.name+' ready to upload');
  }catch(e){setErr(errorText(e));}
 };
 const chooseGallery=async()=>{
  try{
   const picked=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images','videos'] as any,allowsMultipleSelection:false,quality:0.8});
   if(picked.canceled||!picked.assets?.[0])return;
   const asset=picked.assets[0];
   const name=asset.fileName??('phone-media-'+Date.now()+(asset.type==='video'?'.mp4':'.jpg'));
   const file={uri:asset.uri,name,size:asset.fileSize??undefined,mimeType:asset.mimeType??(asset.type==='video'?'video/mp4':'image/jpeg')} as DocumentPicker.DocumentPickerAsset;
   if(file.size&&file.size>50*1024*1024)throw new Error('Media exceeds the 50MB upload limit.');
   setAttachment(file);setAttachmentStatus(file.name+' ready to upload');
  }catch(e){setErr(errorText(e));}
 };
 const send=async()=>{
  let q=input.trim();if((!q&&!attachment)||sending.current)return;
  sending.current=true;setChatBusy(true);setErr('');
  try{
   if(attachment){
    const file=attachment;
    setAttachmentStatus('Uploading '+file.name+' to private cloud storage...');
    const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error('Private workspace session is unavailable.');
    const isApk=file.name.toLowerCase().endsWith('.apk');
    const safeName=file.name.replace(/[^A-Za-z0-9._-]/g,'_');
    const path=user.id+(isApk?'/uploads/apk/':'/chat-attachments/')+Date.now()+'-'+safeName;
    const blob=await (await fetch(file.uri)).blob();
    const {error:uploadError}=await supabase.storage.from('company-files').upload(path,blob,{contentType:file.mimeType??'application/octet-stream',upsert:false});
    if(uploadError)throw uploadError;
    const {data:attachmentLink}=await supabase.storage.from('company-files').createSignedUrl(path,3600);
    let attachmentContext='\nAttachment uploaded to private Supabase Storage: '+file.name+' ('+(file.mimeType??'unknown type')+'), storage path '+path+'.'+(attachmentLink?.signedUrl?'\nAttachment link: '+attachmentLink.signedUrl:'');
    const mime=file.mimeType??'';
    if(isApk){
     setAttachmentStatus('Running APK security checks in cloud...');
     const audit:any=await runCompanyAction('mobile.audit',{storage_path:path});
     if(!audit.ok)throw new Error(audit.error??'APK audit failed');
     attachmentContext+='\nAPK static security audit: '+(audit.findings??[]).map((x:any)=>x.severity+' '+x.title+' ('+x.evidence+')').join('; ')+'\nAnalysis: '+(audit.analysis??'')+'\nLimitations: '+(audit.limitations??[]).join(' ');
     if(audit.dynamic_audit?.job_id){setApkAuditJobId(String(audit.dynamic_audit.job_id));setApkAuditStatus('queued');setApkAuditReport('');attachmentContext+='\nDynamic Android emulator smoke test queued. Job ID: '+audit.dynamic_audit.job_id+'. Use the Check emulator result control in chat when it finishes.';}else{attachmentContext+='\nDynamic emulator test was not queued: '+String(audit.dynamic_audit?.reason??'not configured')+'.';}
    }else if((mime.startsWith('image/')||mime==='application/pdf')&&(!file.size||file.size<=10*1024*1024)){
     setAttachmentStatus('Analyzing attachment content...');
     const base64=await FileSystem.readAsStringAsync(file.uri,{encoding:FileSystem.EncodingType.Base64});
     const analyzed:any=await runCompanyAction('media.analyze',{filename:file.name,mime_type:mime,base64});
     attachmentContext+='\nFile content analysis ('+file.name+'): '+(analyzed.output??'No text analysis returned');
    }else if(mime.startsWith('video/')){
     if(!file.size||file.size<=40*1024*1024){
      setAttachmentStatus('Analyzing video frames and audio in cloud...');
      const analyzed:any=await runCompanyAction('media.video.analyze',{storage_path:path,mime_type:mime});
      if(!analyzed.ok)throw new Error(analyzed.error??'Video analysis failed');
      attachmentContext+='\nVideo analysis: '+(analyzed.output??'No analysis text returned');
     }else{
      attachmentContext+='\nVideo is saved in private cloud storage. It exceeds the current 40MB analysis limit, so it was not sent to Gemini for analysis.';
     }
    }else if(file.name.toLowerCase().endsWith('.zip')||mime==='application/zip'||mime==='application/x-zip-compressed'){
     setAttachmentStatus('Inspecting source archive in private cloud...');
     const analyzed:any=await runCompanyAction('media.archive.analyze',{storage_path:path});
     if(!analyzed.ok)throw new Error(analyzed.error??'Source archive analysis failed');
     attachmentContext+='\nSource archive review: '+analyzed.summary+'\nFiles inspected: '+analyzed.files_inspected+'. Sensitive files were excluded.';
    }else if(/\.(?:docx|xlsx|pptx|odt|ods|odp|rtf)$/i.test(file.name)){
     setAttachmentStatus('Extracting and analyzing document contents in private cloud...');
     const analyzed:any=await runCompanyAction('media.document.analyze',{storage_path:path});
     if(!analyzed.ok)throw new Error(analyzed.error??'Document analysis failed');
     attachmentContext+='\nDocument analysis ('+file.name+'): '+(analyzed.output??'No analysis text returned')+'\nDocument structure: '+JSON.stringify(analyzed.structure??{})+'\nLimitations: '+(analyzed.limitations??[]).join(' ');
    }else{
     const textExtensions=/\.(?:txt|md|json|js|jsx|ts|tsx|py|sh|yml|yaml|xml|html|css|sql|toml|ini|cfg|csv|java|kt|gradle|properties|swift|go|rs|c|cpp|h|hpp|log)$/i;
     const sensitiveName=/(^|[._-])(?:env|secrets?|credentials?|private[-_]?key|passwords?)(?:[._-]|$)/i.test(file.name);
     if(!sensitiveName&&(mime.startsWith('text/')||textExtensions.test(file.name))&&(!file.size||file.size<=2*1024*1024)){
      setAttachmentStatus('Reading text/source file for the shared agents...');
      const content=await FileSystem.readAsStringAsync(file.uri,{encoding:FileSystem.EncodingType.UTF8});
      if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:api[_-]?key|secret|password|token)\s*[:=]\s*["'][A-Za-z0-9_\-]{24,}["']/i.test(content)){
       attachmentContext+='\nText/source file stored privately, but secret-like content was detected and excluded from AI analysis.';
      }else{
       attachmentContext+='\nText/source file content for analysis (summarize; do not echo source): '+content.slice(0,180000);
      }
     }else{
      attachmentContext+='\nFile is safely stored in private Supabase Storage. This file type is not currently parsed in chat; the agents can still use its filename and metadata.';
     }
    }
    q=(q?q+'\n\n':'Please review this attachment and help me with it.')+attachmentContext;
    setAttachment(null);setAttachmentStatus('Uploaded: '+file.name);
   }
   if(q.startsWith('/do '))q=q.slice(4).trim();
   setInput('');
   const response:any=await askCompany(q,{screen:'chat'});
   if(!response?.ok||typeof response.reply!=='string'||!response.reply.trim())throw new Error(response?.error??'AI Company returned an empty reply');
   setAttachment(null);await refresh();
  }catch(e){if(q&&!input.trim())setInput(q);setErr(errorText(e));await refresh();}
  finally{setChatBusy(false);sending.current=false;}
 };
 const checkProviders=async()=>{
  if(providerBusy)return;
  setProviderBusy(true);setErr('');
  try{
   const result:any=await runCompanyAction('providers.test');
   const rows=(result.providers??[]).map((p:any)=>p.name+': '+(p.ok?'connected · '+(p.model??'model unknown')+' · '+(p.latency_ms??'?')+'ms':'FAILED · '+(p.error??'provider unavailable')));
   setProviderReport(rows);
   if(!result.ok)setErr('One or more AI providers failed the live connection test. See the provider results above.');
  }catch(e){setErr(errorText(e));}
  finally{setProviderBusy(false);}
 };
 const toggleWakeWord=async()=>{
  if(Platform.OS!=='android'||!NativeModules.JarvisWake){setErr('Hello Jarvis native service is unavailable in this build. Install the latest APK.');return;}
  setWakeBusy(true);setErr('');
  try{
   if(wakeEnabled){await NativeModules.JarvisWake.stop();setWakeEnabled(false);return;}
   const mic=await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
   if(mic!==PermissionsAndroid.RESULTS.GRANTED)throw new Error('Microphone permission is required for the wake word.');
   if(Number(Platform.Version)>=33){const notification=await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS' as any);if(notification!==PermissionsAndroid.RESULTS.GRANTED)throw new Error('Notification permission is required so the always-on microphone service remains visible.');}
   await NativeModules.JarvisWake.start();setWakeEnabled(true);
  }catch(e){setErr(errorText(e));}
  finally{setWakeBusy(false);}
 };
 const checkApkAudit=async()=>{
  if(!apkAuditJobId||apkAuditBusy)return;
  setApkAuditBusy(true);setErr('');
  try{
   const result:any=await runCompanyAction('mobile.audit.status',{job_id:apkAuditJobId});
   if(result?.report){
    setApkAuditStatus(result.status??'completed');
    setApkAuditReport('Package: '+(result.report.package??'unknown')+' · Installed: '+String(result.report.installed)+' · Process alive: '+String(result.report.process_running_after_20_seconds)+' · Crash: '+String(result.report.fatal_exception_observed)+' · ANR: '+String(result.report.anr_observed)+' · Passed: '+String(result.report.passed)+' · Mode: isolated API 35 emulator smoke test.');
   }else if(result?.ok){setApkAuditStatus(result.status??'queued');setApkAuditReport(result.detail??'Emulator is still running.');}
   else {setApkAuditStatus(result.status??'failed');setApkAuditReport(result.error??'Dynamic APK test failed.');}
  }catch(e){setErr(errorText(e));}
  finally{setApkAuditBusy(false);}
 };
 const checkRepairCi=async()=>{
  if(!repairPrNumber||repairCiBusy)return;
  setRepairCiBusy(true);
  try{
   const result:any=await runCompanyAction('repair.status',{pull_request_number:repairPrNumber});
   if(!result?.ok)throw new Error(result?.error??'Could not read GitHub CI status');
   setRepairCi(result.state==='passed'?'passed · all GitHub checks green':result.state==='failed'?'failed · inspect GitHub checks before merge':'pending · GitHub Actions still running');
   setRepairCiDetails((result.checks??[]).map((x:any)=>x.name+': '+(x.conclusion??x.status)));
  }catch(e){setErr(errorText(e));}
  finally{setRepairCiBusy(false);}
 };
 const mergeRepair=()=>{
  if(!repairPrNumber||repairCiBusy||!repairCi.startsWith('passed'))return;
  Alert.alert('Approve Self Repair merge?','GitHub CI is green. This will squash-merge Self Repair PR #'+repairPrNumber+' into main.',[
   {text:'Cancel',style:'cancel'},
   {text:'Approve and merge',style:'destructive',onPress:async()=>{
    setRepairCiBusy(true);
    try{
     const result:any=await runCompanyAction('repair.merge',{pull_request_number:repairPrNumber,confirm_owner_approval:true});
     if(!result?.ok||result.merged!==true)throw new Error(result?.error??'GitHub did not confirm merge');
     setRepairCi('merged · '+(result.merge_commit_sha??'GitHub confirmed'));
     setRepairCiDetails(v=>[...v,'Owner approved merge: '+(result.url??'PR #'+repairPrNumber)]);
     await refresh();
    }catch(e){setErr(errorText(e));}
    finally{setRepairCiBusy(false);}
   }}
  ]);
 };
 const repair=async()=>{
  if(repairing.current||!repairPath.trim()||!repairError.trim()||!repairCode.trim())return;
  repairing.current=true;setRepairBusy(true);setErr('');
  const request='Please repair this file in our shared chat. File: '+repairPath.trim()+'\nError: '+repairError.trim();
  try{
   await postMessage(request,'user');
   const result:any=await runCompanyAction('repair.suggest',{file_path:repairPath.trim(),source_code:repairCode,error_log:repairError});
   if(!result?.ok)throw new Error(result?.error??'Self Repair could not produce a safe patch');
   if(result.github_pull_request?.number)setRepairPrNumber(Number(result.github_pull_request.number));
   const summary='Self Repair diagnosis: '+result.diagnosis+'\nRoot cause: '+result.root_cause+'\nIndependent review: '+(result.review?.approved?'Approved':'Rejected')+' ('+(result.review?.severity??'unknown')+')\n'+(result.review?.summary??'')+'\n'+(result.github_pull_request?.url?'GitHub commit/PR created: '+result.github_pull_request.url:'GitHub PR not created: '+(result.github_error??'not available'))+'\nGitHub CI: pending status check. Tests run in the PR workflow; merge remains subject to owner approval.\nSuggested tests: '+(result.tests??[]).join('; ')+'\nRisks: '+(result.risks??[]).join('; ')+'\nRepair ZIP: '+(result.url??'not available');
   await postMessage(summary,'agent');
   setRepairCode('');setRepairError('');setRepairPath('');
   await refresh();
  }catch(e){setErr(errorText(e));await refresh();}
  finally{setRepairBusy(false);repairing.current=false;}
 };
 const visible=messages.filter(m=>m.room_id==='company'&&(m.kind==='user'||m.sender_name==='AI Company'));
 return <Screen scrollable={false} style={{paddingHorizontal:14,paddingTop:10,gap:12,flex:1}}>
  <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
  <View style={{paddingBottom:10,borderBottomWidth:1,borderBottomColor:palette.line,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
   <View><Text style={{color:palette.text,fontSize:23,fontWeight:'800'}}>AI Company</Text>
   <Text style={{color:palette.muted,fontSize:12}}>One shared chat · five equal AI teammates</Text></View>
  </View>
  <Text style={{color:palette.muted,fontSize:11,textAlign:'center'}}>You + five independent AI teammates · one shared conversation</Text>
  <ScrollView ref={scrollRef} style={{flex:1}} contentContainerStyle={{gap:12,paddingVertical:8,flexGrow:1}} keyboardDismissMode={Platform.OS==='ios'?'interactive':'on-drag'} keyboardShouldPersistTaps="handled" onContentSizeChange={()=>scrollRef.current?.scrollToEnd({animated:true})}>
  {visible.length===0&&!chatBusy&&!repairBusy?<View style={{minHeight:300,justifyContent:'center',alignItems:'center',paddingHorizontal:18}}>
   <Text style={{fontSize:30,fontWeight:'800',color:palette.text,textAlign:'center'}}>What can we build today?</Text>
   <Text style={{color:palette.muted,textAlign:'center',marginTop:10,lineHeight:22}}>Ask anything, build something, or repair code. The agents respond together in this conversation.</Text>
  </View>:null}
  {visible.map(m=>{
   const user=m.kind==='user';const label=roleLabel(m.sender_name??'',m.kind);
   return <View key={m.id} style={{alignSelf:user?'flex-end':'stretch',maxWidth:user?'90%':'100%',backgroundColor:user?palette.panel2:palette.panel,borderColor:palette.line,borderWidth:1,borderRadius:18,padding:14,gap:7}}>
    <Text style={{color:user?palette.accent:palette.text,fontWeight:'800',fontSize:13}}>{label}</Text>
    <ChatMarkdown content={m.content}/>
    <Text style={{color:palette.muted,fontSize:10,alignSelf:'flex-end'}}>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</Text>
   </View>;
  })}
  {chatBusy||repairBusy?<View style={{backgroundColor:palette.panel,borderRadius:14,padding:14,flexDirection:'row',alignItems:'center',gap:10}}><ActivityIndicator color={palette.accent}/><Text style={{color:palette.muted,flex:1}}>{repairBusy?'Self Repair is working…':'AI Company is replying…'}</Text></View>:null}
  </ScrollView>
  {err?<Text style={{color:palette.red}}>{err}</Text>:null}
  {voiceOpen?<Voice inline onClose={()=>{setVoiceOpen(false);void refresh();}}/>:null}
   <View style={{backgroundColor:palette.panel,borderWidth:1,borderColor:palette.line,borderRadius:22,padding:11,gap:9}}>

   {attachment?<View style={{flexDirection:'row',alignItems:'center',gap:10}}>{attachment.mimeType?.startsWith('image/')?<Image source={{uri:attachment.uri}} style={{width:54,height:54,borderRadius:9}} resizeMode="cover"/>:<Text style={{fontSize:24}}>{attachment.mimeType?.startsWith('video/')?'🎬':'📎'}</Text>}<View style={{flex:1}}><Text numberOfLines={1} style={{color:palette.text,fontSize:12}}>{attachment.name}</Text><Text style={{color:palette.muted,fontSize:10}}>{attachment.size?Math.round(attachment.size/1024)+' KB':'Ready to upload'}</Text></View><Text onPress={()=>{setAttachment(null);setAttachmentStatus('');}} style={{color:palette.red}}>Remove</Text></View>:null}
   {attachmentStatus?<Text style={{color:palette.muted,fontSize:11}}>{attachmentStatus}</Text>:null}
   <TextInput value={input} onChangeText={setInput} placeholder="Message AI Company…" placeholderTextColor={palette.muted} multiline style={{color:palette.text,minHeight:54,maxHeight:150,paddingHorizontal:8,paddingTop:8,textAlignVertical:'top',fontSize:16}}/>
   <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
    <Pressable accessibilityLabel="Attach a file" onPress={chooseAttachment} disabled={chatBusy} style={{backgroundColor:palette.panel2,borderRadius:18,width:42,height:42,alignItems:'center',justifyContent:'center'}}><Text style={{color:palette.text,fontSize:21}}>＋</Text></Pressable>
    <Pressable accessibilityLabel="Attach a photo or video" onPress={chooseGallery} disabled={chatBusy} style={{backgroundColor:palette.panel2,borderRadius:18,width:42,height:42,alignItems:'center',justifyContent:'center'}}><Text style={{color:palette.text,fontSize:19}}>▧</Text></Pressable>
    <Pressable accessibilityLabel={voiceOpen?"Close voice chat":"Start voice chat"} onPress={()=>setVoiceOpen(v=>!v)} disabled={chatBusy} style={{backgroundColor:palette.panel2,borderRadius:18,width:42,height:42,alignItems:'center',justifyContent:'center'}}><Text style={{color:palette.text,fontSize:19}}>{voiceOpen?'×':'🎙'}</Text></Pressable>
    <View style={{flex:1}}/>
    <Pressable onPress={send} disabled={chatBusy||(!input.trim()&&!attachment)} style={{backgroundColor:palette.accent,borderRadius:18,paddingHorizontal:22,paddingVertical:11,opacity:chatBusy?0.5:1}}>
     <Text style={{color:'#fff',fontWeight:'800'}}>{chatBusy?'Working…':'Send'}</Text>
    </Pressable>
   </View>
  </View>
 </KeyboardAvoidingView>
 </Screen>;
}
