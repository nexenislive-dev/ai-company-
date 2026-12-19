import React,{useEffect,useState} from 'react';
import {Text,Pressable} from 'react-native';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
export default function Status(){
 const [checks,setChecks]=useState<any>(null),[busy,setBusy]=useState(false),[testing,setTesting]=useState(false),[providerResults,setProviderResults]=useState<any[]>([]),[error,setError]=useState('');
 const refresh=async()=>{setBusy(true);setError('');try{const r:any=await runCompanyAction('system.health');setChecks(r.checks??null);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const testProviders=async()=>{setTesting(true);setError('');try{const r:any=await runCompanyAction('providers.test');setProviderResults(r.providers??[]);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setTesting(false);}};
 useEffect(()=>{refresh();},[]);
 const rows=checks?[
  ['Supabase database',checks.supabase?.ok,checks.supabase?.detail],
  ['Piston code execution',checks.piston?.ok,checks.piston?.runtimes?checks.piston.runtimes+' runtimes available':checks.piston?.error],
  ['Web scraping',checks.web_scraper?.ok,checks.web_scraper?.detail],
  ['Supabase on-demand task engine',checks.supabase_task_engine?.ok,checks.supabase_task_engine?.detail],
  ['Optional background worker',checks.task_worker?.ok,checks.task_worker?.detail],
  ['Blender worker',checks.blender?.ok,checks.blender?.detail??checks.blender?.error],
  
  ['GitHub integration',checks.github?.configured,checks.github?.configured?'GITHUB_TOKEN configured':'GITHUB_TOKEN missing'],
  ['Gemini Live',checks.gemini_live?.configured,checks.gemini_live?.configured?'Gemini key configured; token not issued during health check':'AI_KEY_3 missing'],
  ...Object.entries(checks.providers??{}).map(([k,v]:any)=>[k,v.configured,v.configured?'Secret configured; provider connectivity not tested':'Secret missing'])
 ]:[];
 return <Screen><Heading>Integration Health</Heading><Muted>Shows actual endpoint reachability and secret presence. A configured key is not the same as a successful provider request.</Muted><Card><Pressable style={styles.button} onPress={refresh} disabled={busy}><Text style={styles.buttonText}>{busy?'Checking live services...':'Refresh health checks'}</Text></Pressable><Pressable style={styles.button} onPress={testProviders} disabled={testing}><Text style={styles.buttonText}>{testing?'Testing five AI providers...':'Test all 5 AI keys live'}</Text></Pressable>{providerResults.map((p:any)=><Text key={p.name} style={styles.small}>{p.ok?'● CONNECTED':'● FAILED'} · {p.name} · {p.model??''} · {p.latency_ms??'—'} ms {p.error??''}</Text>)}{error?<Text style={{color:palette.red}}>{error}</Text>:null}</Card>{rows.map(([name,ok,detail]:any)=><Card key={name}><Text style={styles.text}>{ok?'● ONLINE':'● OFFLINE / NOT VERIFIED'} · {name}</Text><Text style={styles.small}>{String(detail??'No details')}</Text></Card>)}</Screen>;
}