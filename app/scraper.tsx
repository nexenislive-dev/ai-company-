import React,{useEffect,useState} from 'react';
import {Text,TextInput,Pressable,ScrollView,Linking} from 'react-native';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {scrapeWeb} from '../lib/tools';
import {runCompanyAction} from '../lib/ai';
import {palette} from '../lib/ui';
type Result={url?:string;title?:string;content?:string;links?:{url:string;text:string}[];bytes?:number;status?:number};
export default function Scraper(){
 const [url,setUrl]=useState('https://example.com'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[data,setData]=useState<Result|null>(null),[browserJob,setBrowserJob]=useState(''),[browserStatus,setBrowserStatus]=useState('');

 useEffect(()=>{
  if(!browserJob)return;
  let cancelled=false,timer:any=null;
  const poll=async()=>{
   try{
    const r:any=await runCompanyAction('tools.browser.status',{job_id:browserJob});
    if(cancelled)return;
    if(r.status==='completed'&&r.report){
     const report=r.report;
     const findings=(report.passive_security_findings??[]).map((x:any)=>x.severity.toUpperCase()+' · '+x.title+' — '+x.evidence).join('\\n');
     const headers=Object.entries(report.security_headers??{}).map(([k,v])=>k+': '+(v??'missing')).join('\\n');
     const formSummary=(report.forms??[]).map((x:any)=>x.method.toUpperCase()+' '+x.action+' · '+x.fields+' fields · '+x.password_fields+' password fields').join('\\n');
     setData({url:report.final_url,title:report.title,content:String(report.text??'')+'\\n\\nPASSIVE SECURITY REVIEW\\n'+(findings||'No heuristic findings from the enabled checks.')+'\\n\\nSECURITY HEADERS\\n'+headers+'\\n\\nFORMS (metadata only)\\n'+formSummary,links:report.links??[],bytes:report.text?.length??0,status:report.http_status});
     setBrowserStatus('Browser extraction complete · '+(report.request_count??0)+' requests · '+(report.blocked_requests??0)+' blocked.');
     setBrowserJob('');
    }else if(r.status==='failed'){
     setError(r.error??'Browser extraction failed');setBrowserStatus('Browser extraction failed');setBrowserJob('');
    }else{
     setBrowserStatus('Browser runner: '+String(r.status??'queued')+'. Checking again in 8 seconds…');
     timer=setTimeout(poll,8000);
    }
   }catch(e){
    if(!cancelled){setBrowserStatus('Checking browser job…');timer=setTimeout(poll,8000);}
   }
  };
  timer=setTimeout(poll,5000);
  return()=>{cancelled=true;if(timer)clearTimeout(timer);};
 },[browserJob]);
 const browserRun=async()=>{
  setBusy(true);setError('');setData(null);setBrowserStatus('Validating URL and starting isolated Chromium…');
  try{
   const r:any=await runCompanyAction('tools.browser.start',{url:url.trim()});
   if(!r.ok||!r.job_id)throw new Error(r.error??'Browser job could not be started');
   setBrowserJob(r.job_id);setBrowserStatus('Browser job queued · '+r.job_id);
  }catch(e){setError(e instanceof Error?e.message:String(e));setBrowserStatus('Browser job did not start.');}
  finally{setBusy(false);}
 };
 const run=async()=>{setBusy(true);setError('');setData(null);try{const r:any=await scrapeWeb(url.trim());if(!r.ok)throw new Error(r.error??'Scraping failed');setData(r.data??r);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Live Web Scraper</Heading><Muted>Fetches public HTML/text pages through the secured backend. Private IPs, local hosts, non-web protocols, oversized pages and unsafe redirects are blocked.</Muted><Card><TextInput value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" style={styles.input} placeholder="https://website.com/page" placeholderTextColor={palette.muted}/><Pressable style={styles.button} onPress={run} disabled={busy}><Text style={styles.buttonText}>{busy?'Scraping live page...':'Scrape URL'}</Text></Pressable>
 <Pressable style={styles.button} onPress={browserRun} disabled={busy||!!browserJob}><Text style={styles.buttonText}>{browserJob?'Browser research running…':'Open Chromium and extract rendered page'}</Text></Pressable>{browserStatus?<Text style={styles.small}>{browserStatus}</Text>:null}{error?<Text style={{color:palette.red}}>{error}</Text>:null}</Card>
 {data?<Card><Text style={styles.text}>{data.title||'Scraped page'}</Text><Text style={styles.small}>{data.url} · HTTP {data.status} · {data.bytes} bytes</Text><ScrollView style={{maxHeight:380}}><Text selectable style={styles.text}>{data.content}</Text></ScrollView></Card>:null}
 {data?.links?.length?<Card><Text style={styles.text}>Extracted links ({data.links.length})</Text>{data.links.map((x,i)=><Pressable key={x.url+i} onPress={()=>Linking.openURL(x.url)}><Text style={{color:palette.accent,paddingVertical:5}}>{x.text||x.url}</Text><Text style={styles.small}>{x.url}</Text></Pressable>)}</Card>:null}
 </Screen>;
}