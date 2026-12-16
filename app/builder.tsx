import React,{useState} from 'react';
import {Text,TextInput,Pressable} from 'react-native';
import * as Linking from 'expo-linking';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
export default function Builder(){
 const [brief,setBrief]=useState('Build a responsive starter app with a clean UI, modular source files, README and basic tests.'),[busy,setBusy]=useState(false),[result,setResult]=useState(''),[url,setUrl]=useState(''),[files,setFiles]=useState<string[]>([]),[review,setReview]=useState('');
 const generate=async()=>{setBusy(true);setResult('Planning, generating files and running AI security review...');setUrl('');setFiles([]);setReview('');try{const r:any=await runCompanyAction('project.generate',{brief});setUrl(r.url??'');setFiles(r.files??[]);setReview(r.security_review??'');setResult(r.ok?'Source ZIP created in private cloud storage.':'No artifact returned.');}catch(e){setResult(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Autonomous Project Builder</Heading><Muted>Generate a multi-file source project, validate paths and size, run an AI security review, then package it as a ZIP in private cloud storage.</Muted><Card><Text style={styles.text}>Project requirements</Text><TextInput value={brief} onChangeText={setBrief} multiline style={[styles.input,{minHeight:160,textAlignVertical:'top'}]} placeholder="Describe the app, platform, screens, backend and acceptance criteria..." placeholderTextColor={palette.muted}/><Pressable style={styles.button} onPress={generate} disabled={busy}><Text style={styles.buttonText}>{busy?'Generating project...':'Generate source ZIP'}</Text></Pressable><Text style={styles.text}>{result}</Text>{url?<Pressable onPress={()=>Linking.openURL(url)}><Text style={{color:palette.accent}}>Open generated ZIP (signed link valid 1 hour)</Text></Pressable>:null}</Card>
 {files.length>0?<Card><Text style={styles.text}>Generated files ({files.length})</Text>{files.map(p=><Text key={p} style={styles.small}>{p}</Text>)}</Card>:null}
 {review?<Card><Text style={styles.text}>Security review</Text><Text selectable style={styles.text}>{review}</Text></Card>:null}</Screen>;
}