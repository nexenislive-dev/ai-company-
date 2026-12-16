import React,{useState} from 'react';
import {Text,TextInput,Pressable,ScrollView,Linking} from 'react-native';
import {Screen,Heading,Card,Muted,styles} from '../components/Screen';
import {scrapeWeb} from '../lib/tools';
import {palette} from '../lib/ui';
type Result={url?:string;title?:string;content?:string;links?:{url:string;text:string}[];bytes?:number;status?:number};
export default function Scraper(){
 const [url,setUrl]=useState('https://example.com'),[busy,setBusy]=useState(false),[error,setError]=useState(''),[data,setData]=useState<Result|null>(null);
 const run=async()=>{setBusy(true);setError('');setData(null);try{const r:any=await scrapeWeb(url.trim());if(!r.ok)throw new Error(r.error??'Scraping failed');setData(r.data??r);}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Screen><Heading>Live Web Scraper</Heading><Muted>Fetches public HTML/text pages through the secured backend. Private IPs, local hosts, non-web protocols, oversized pages and unsafe redirects are blocked.</Muted><Card><TextInput value={url} onChangeText={setUrl} autoCapitalize="none" keyboardType="url" style={styles.input} placeholder="https://website.com/page" placeholderTextColor={palette.muted}/><Pressable style={styles.button} onPress={run} disabled={busy}><Text style={styles.buttonText}>{busy?'Scraping live page...':'Scrape URL'}</Text></Pressable>{error?<Text style={{color:palette.red}}>{error}</Text>:null}</Card>
 {data?<Card><Text style={styles.text}>{data.title||'Scraped page'}</Text><Text style={styles.small}>{data.url} · HTTP {data.status} · {data.bytes} bytes</Text><ScrollView style={{maxHeight:380}}><Text selectable style={styles.text}>{data.content}</Text></ScrollView></Card>:null}
 {data?.links?.length?<Card><Text style={styles.text}>Extracted links ({data.links.length})</Text>{data.links.map((x,i)=><Pressable key={x.url+i} onPress={()=>Linking.openURL(x.url)}><Text style={{color:palette.accent,paddingVertical:5}}>{x.text||x.url}</Text><Text style={styles.small}>{x.url}</Text></Pressable>)}</Card>:null}
 </Screen>;
}