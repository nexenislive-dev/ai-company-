import React,{useState} from 'react';
import {Text,TextInput,Pressable} from 'react-native';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {supabase} from '../lib/supabase';
import {palette} from '../lib/ui';
export default function Login(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[mode,setMode]=useState<'in'|'up'>('in'),[notice,setNotice]=useState('');
 const submit=async()=>{setBusy(true);setNotice('');try{const result=mode==='in'?await supabase.auth.signInWithPassword({email:email.trim(),password}):await supabase.auth.signUp({email:email.trim(),password});if(result.error)throw result.error;setNotice(mode==='up'?'Account created. Confirm your email if confirmation is enabled.':'Signed in.');}catch(e){setNotice(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Screen><Heading>AI Company Ultimate</Heading><Muted>Private owner workspace. Sign in with your Supabase Auth account.</Muted><Card><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email" placeholderTextColor={palette.muted} style={styles.input}/><TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" placeholderTextColor={palette.muted} style={styles.input}/><Pressable onPress={submit} style={styles.button} disabled={busy}><Text style={styles.buttonText}>{busy?'Please wait':mode==='in'?'Sign in':'Create account'}</Text></Pressable><Pressable onPress={()=>setMode(mode==='in'?'up':'in')}><Text style={{color:palette.accent,textAlign:'center'}}>{mode==='in'?'Create owner account':'Already registered? Sign in'}</Text></Pressable><Text style={styles.text}>{notice}</Text></Card></Screen>;
}