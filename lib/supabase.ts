import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://dqilmgqhgzgxygwtpcgo.supabase.co';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_4PQ9b-gHc3EPevViakozmA_lkE_32-T';
export const supabaseConfigured = Boolean(url && key);
export const supabase = createClient(url,key,{auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
function readableError(value:any):string{
 if(value==null)return '';
 if(typeof value==='string')return value;
 if(value instanceof Error)return value.message||value.name;
 if(typeof value==='object'){
  const fields=['message','error_description','details','hint','code','msg'];
  const parts=fields.map(k=>value[k]).filter(v=>typeof v==='string'&&v.trim());
  if(parts.length)return [...new Set(parts)].join(' · ').slice(0,1600);
  try{return JSON.stringify(value).slice(0,1600);}catch{return '[Unserializable error object]';}
 }
 return String(value);
}
async function functionErrorMessage(error:any):Promise<string>{
 const fallback=readableError(error)||'Edge Function request failed';
 const response=error?.context;
 if(response&&typeof response.clone==='function'){
  try{
   const body=await response.clone().json();
   const detail=readableError(body?.error??body?.message??body?.msg??body);
   if(detail)return detail;
  }catch{
   try{
    const raw=await response.clone().text();
    if(raw.trim())return raw.slice(0,1600);
   }catch{}
  }
 }
 return fallback;
}
export async function invokeBrain<T=unknown>(action:string,payload:Record<string,unknown>={}):Promise<T>{
 const {data,error}=await supabase.functions.invoke('smooth-handler',{body:{action,...payload}});
 if(error)throw new Error(await functionErrorMessage(error));
 const returnedError=readableError((data as any)?.error);
 if(returnedError)throw new Error(returnedError);
 return data as T;
}
