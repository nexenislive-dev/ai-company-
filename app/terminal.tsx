import React,{useState} from 'react';
import { Text,TextInput,Pressable } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { executeCode } from '../lib/tools';
import { palette } from '../lib/ui';
export default function Terminal(){
 const [language,setLanguage]=useState('python'),[code,setCode]=useState('print("Hello from AI Company")'),[output,setOutput]=useState(''),[busy,setBusy]=useState(false);
 const run=async()=>{setBusy(true);setOutput('');const r=await executeCode(language,code);setOutput(r.ok?(r.output||'Executed with no output'):(r.error||'Execution failed'));setBusy(false);};
 return <Screen><Heading>Code Execution Terminal</Heading><Muted>Runs code through the configured Piston API. Never execute untrusted code outside the remote sandbox.</Muted><TextInput value={language} onChangeText={setLanguage} style={styles.input} placeholder="Language e.g. python" placeholderTextColor={palette.muted}/><TextInput value={code} onChangeText={setCode} multiline autoCapitalize="none" style={[styles.input,{minHeight:220,fontFamily:'monospace',textAlignVertical:'top'}]}/><Pressable onPress={run} style={styles.button}><Text style={styles.buttonText}>{busy?'Running...':'Run code'}</Text></Pressable><Card><Text style={styles.text}>Output / Errors</Text><Text selectable style={styles.text}>{output||'No execution yet.'}</Text></Card></Screen>;
}