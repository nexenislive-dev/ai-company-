import React,{useEffect,useState} from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator,View,Text,Pressable } from 'react-native';
import { palette } from '../lib/ui';
import { supabase } from '../lib/supabase';
const tabs = [
  ['index','Chat','chatbubbles'],['team','Team','people'],['tasks','Tasks','checkbox'],
  ['terminal','Terminal','terminal'],['files','Files','folder'],['analytics','Analytics','stats-chart'],['deploy','Deploy','rocket']
] as const;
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
    <Tabs.Screen name="builder" options={{href:null,title:"Builder"}}/><Tabs.Screen name="audit" options={{href:null,title:'Security Audit'}}/>
    <Tabs.Screen name="voice" options={{href:null,title:'Voice'}}/><Tabs.Screen name="modules" options={{href:null,title:'Modules'}}/><Tabs.Screen name="media" options={{href:null,title:'Media'}}/><Tabs.Screen name="scraper" options={{href:null,title:'Web Scraper'}}/><Tabs.Screen name="blender" options={{href:null,title:'Blender'}}/><Tabs.Screen name="bug-hunter" options={{href:null,title:'Bug Hunter'}}/><Tabs.Screen name="self-repair" options={{href:null,title:'Self Repair'}}/><Tabs.Screen name="status" options={{href:null,title:'Status'}}/><Tabs.Screen name="memory" options={{href:null,title:'Memory'}}/>
  </Tabs>;
}
