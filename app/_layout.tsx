import React,{useEffect,useState} from 'react';
import { Tabs, useRouter, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator,View } from 'react-native';
import { palette } from '../lib/ui';
import { supabase } from '../lib/supabase';
const tabs = [
  ['index','Chat','chatbubbles'],['team','Team','people'],['tasks','Tasks','checkbox'],
  ['terminal','Terminal','terminal'],['files','Files','folder'],['analytics','Analytics','stats-chart'],['deploy','Deploy','rocket']
] as const;
export default function Layout() {
 const [ready,setReady]=useState(false),[signedIn,setSignedIn]=useState(false);
 const router=useRouter(),segments=useSegments();
 useEffect(()=>{supabase.auth.getSession().then(({data})=>{setSignedIn(Boolean(data.session));setReady(true);});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setSignedIn(Boolean(session)));
  return ()=>subscription.unsubscribe();
 },[]);
 useEffect(()=>{if(!ready)return;const onLogin=segments[0]==='login';if(!signedIn&&!onLogin)router.replace('/login');if(signedIn&&onLogin)router.replace('/');},[ready,signedIn,segments]);
 if(!ready)return <View style={{flex:1,backgroundColor:palette.bg,alignItems:'center',justifyContent:'center'}}><ActivityIndicator color={palette.accent}/></View>;
 if(!signedIn)return <Tabs screenOptions={{headerShown:false}}><Tabs.Screen name="login" options={{href:null}}/></Tabs>;
 return <Tabs screenOptions={{headerStyle:{backgroundColor:palette.bg},headerTintColor:palette.text,tabBarStyle:{backgroundColor:palette.panel,borderTopColor:palette.line},tabBarActiveTintColor:palette.accent,tabBarInactiveTintColor:palette.muted}}>
    {tabs.map(([name,title,icon])=><Tabs.Screen key={name} name={name} options={{title,tabBarIcon:({color,size})=><Ionicons name={icon as any} color={color} size={size}/>,headerTitle:'AI Company Ultimate'}}/>)}
    <Tabs.Screen name="login" options={{href:null}}/><Tabs.Screen name="builder" options={{href:null,title:"Builder"}}/><Tabs.Screen name="audit" options={{href:null,title:'Security Audit'}}/>
    <Tabs.Screen name="voice" options={{href:null,title:'Voice'}}/><Tabs.Screen name="modules" options={{href:null,title:'Modules'}}/><Tabs.Screen name="media" options={{href:null,title:'Media'}}/><Tabs.Screen name="scraper" options={{href:null,title:'Web Scraper'}}/><Tabs.Screen name="blender" options={{href:null,title:'Blender'}}/><Tabs.Screen name="bug-hunter" options={{href:null,title:'Bug Hunter'}}/><Tabs.Screen name="self-repair" options={{href:null,title:'Self Repair'}}/><Tabs.Screen name="status" options={{href:null,title:'Status'}}/><Tabs.Screen name="memory" options={{href:null,title:'Memory'}}/>
  </Tabs>;
}