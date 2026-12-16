import React,{useEffect,useState} from 'react';
import {Text,TextInput,Pressable,ScrollView} from 'react-native';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
export default function Memory(){
 const [items,setItems]=useState<any[]>([]),[content,setContent]=useState(''),[importance,setImportance]=useState('3'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{try{const r:any=await runCompanyAction('memory.list');setItems(r.memories??[]);}catch(e){setError(String(e));}};
 useEffect(()=>{load();},[]);
 const save=async()=>{if(!content.trim())return;setBusy(true);setError('');try{await runCompanyAction('memory.add',{content:content.trim(),importance:Number(importance)});setContent('');await load();}catch(e){setError(String(e));}finally{setBusy(false);}};
 const remove=async(id:string)=>{try{await runCompanyAction('memory.delete',{id});await load();}catch(e){setError(String(e));}};
 return <Screen><Heading>Agent Memory & Preferences</Heading><Muted>Saved project decisions and owner preferences are injected into future agent discussions. Do not store passwords, API keys or sensitive personal data.</Muted><Card><TextInput value={content} onChangeText={setContent} multiline style={[styles.input,{minHeight:90,textAlignVertical:'top'}]} placeholder="Remember a project requirement, coding preference or decision..." placeholderTextColor={palette.muted}/><TextInput value={importance} onChangeText={setImportance} keyboardType="numeric" style={styles.input} placeholder="Importance 1–5" placeholderTextColor={palette.muted}/><Pressable style={styles.button} onPress={save} disabled={busy||!content.trim()}><Text style={styles.buttonText}>{busy?'Saving...':'Save memory'}</Text></Pressable>{error?<Text style={{color:palette.red}}>{error}</Text>:null}</Card><Card><Text style={styles.text}>Saved memories ({items.length})</Text><ScrollView style={{maxHeight:420}}>{items.map(item=><Card key={item.id}><Text style={styles.small}>Importance {item.importance} · {new Date(item.created_at).toLocaleString()}</Text><Text selectable style={styles.text}>{item.content}</Text><Pressable onPress={()=>remove(item.id)}><Text style={{color:palette.red}}>Delete memory</Text></Pressable></Card>)}</ScrollView></Card></Screen>;
}