import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://dqilmgqhgzgxygwtpcgo.supabase.co';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_4PQ9b-gHc3EPevViakozmA_lkE_32-T';
export const supabaseConfigured = Boolean(url && key);
export const supabase = createClient(url,key,{auth:{storage:AsyncStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
async function functionErrorMessage(error:any):Promise<string>{
 const fallback=String(error?.message??'Edge Function request failed');
 const response=error?.context;
 if(response&&typeof response.clone==='function'){
  try{
   const body=await response.clone().json();
   const detail=body?.error??body?.message??body?.msg;
   if(typeof detail==='string'&&detail.trim())return detail.slice(0,1200);
   return JSON.stringify(body).slice(0,1200);
  }catch{
   try{
    const raw=await response.clone().text();
    if(raw.trim())return raw.slice(0,1200);
   }catch{}
  }
 }
 return fallback;
}
export async function invokeBrain<T=unknown>(action:string,payload:Record<string,unknown>={}):Promise<T>{
 const {data,error}=await supabase.functions.invoke('smooth-handler',{body:{action,...payload}});
 if(error)throw new Error(await functionErrorMessage(error));
 if((data as any)?.error)throw new Error(String((data as any).error));
 return data as T;
}
