import React,{useState} from 'react';
import { Text,TextInput,Pressable } from 'react-native';
import { Screen,Heading,Card,Muted,styles } from '../components/Screen';
import { auditCode } from '../lib/tools';
import { palette } from '../lib/ui';
export default function Audit(){const [code,setCode]=useState(''),[result,setResult]=useState('');const run=async()=>{const r=await auditCode(code);setResult(r.output??r.error??'No result');};return <Screen><Heading>Security Auditor</Heading><Muted>AI-assisted defensive code review. This is not a substitute for SAST, dependency scanning or penetration testing.</Muted><TextInput value={code} onChangeText={setCode} multiline style={[styles.input,{minHeight:200,textAlignVertical:'top'}]} placeholder="Paste code to review" placeholderTextColor={palette.muted}/><Pressable style={styles.button} onPress={run}><Text style={styles.buttonText}>Review code</Text></Pressable><Card><Text selectable style={styles.text}>{result}</Text></Card></Screen>;}