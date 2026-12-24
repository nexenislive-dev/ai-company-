import React,{useEffect,useState} from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator,View,Text,Pressable } from 'react-native';
import { palette } from '../lib/ui';
import { supabase } from '../lib/supabase';
const tabs = [['index','Chat','chatbubbles']] as const;
export default function Layout() {
 const [ready,setReady]=useState(false),[authError,setAuthError]=useState('');
 useEffect(()=>{
  let active=true;
  const boot=async()=>{
   try{
    const {data,error}=await supabase.auth.getSession();
    if(error)throw error;
    if(!data.session){
     const {error:anonymousError}=await supabase.auth.signInAnonymously();
     if(anonymousError)throw new Error('Automatic private session could not start. Enable Anonymous Sign-Ins in Supabase Authentication settings and reopen the app.');
    }
    if(active){setAuthError('');setReady(true);}
   }catch(e){
    if(active){setAuthError(e instanceof Error?e.message:String(e));setReady(true);}
   }
  };
  void boot();
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
   if(session&&active){setAuthError('');setReady(true);}
  });
  return ()=>{active=false;subscription.unsubscribe();};
 },[]);
 if(!ready)return <View style={{flex:1,backgroundColor:palette.bg,alignItems:'center',justifyContent:'center'}}><ActivityIndicator color={palette.accent}/><Text style={{color:palette.text,marginTop:12}}>Starting private workspace…</Text></View>;
 if(authError)return <View style={{flex:1,backgroundColor:palette.bg,alignItems:'center',justifyContent:'center',padding:24}}><Text style={{color:palette.text,textAlign:'center',marginBottom:16}}>{authError}</Text><Pressable onPress={()=>{setReady(false);setAuthError('');void supabase.auth.signInAnonymously().then(({error})=>{if(error)throw error;setReady(true);}).catch(e=>{setAuthError(e instanceof Error?e.message:String(e));setReady(true);});}} style={{backgroundColor:palette.accent,padding:14,borderRadius:12}}><Text style={{color:'#fff',fontWeight:'700'}}>Retry</Text></Pressable></View>;
 return <Tabs screenOptions={{headerStyle:{backgroundColor:palette.bg},headerTintColor:palette.text,tabBarStyle:{backgroundColor:palette.panel,borderTopColor:palette.line},tabBarActiveTintColor:palette.accent,tabBarInactiveTintColor:palette.muted}}>
    {tabs.map(([name,title,icon])=><Tabs.Screen key={name} name={name} options={{title,tabBarIcon:({color,size})=><Ionicons name={icon as any} color={color} size={size}/>,headerTitle:'AI Company Ultimate'}}/>)}
    <Tabs.Screen name="files" options={{href:null}}/><Tabs.Screen name="media" options={{href:null}}/><Tabs.Screen name="voice" options={{href:null}}/><Tabs.Screen name="blender" options={{href:null}}/><Tabs.Screen name="scraper" options={{href:null}}/><Tabs.Screen name="bug-hunter" options={{href:null}}/>
    <Tabs.Screen name="phone" options={{href:null}}/><Tabs.Screen name="team" options={{href:null}}/><Tabs.Screen name="tasks" options={{href:null}}/>
    <Tabs.Screen name="terminal" options={{href:null}}/><Tabs.Screen name="analytics" options={{href:null}}/><Tabs.Screen name="deploy" options={{href:null}}/>
    <Tabs.Screen name="builder" options={{href:null}}/><Tabs.Screen name="audit" options={{href:null}}/>
    <Tabs.Screen name="modules" options={{href:null}}/><Tabs.Screen name="self-repair" options={{href:null}}/>
    <Tabs.Screen name="status" options={{href:null}}/><Tabs.Screen name="memory" options={{href:null}}/>
  </Tabs>;
}
