import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY='ai_company_termux_bridge_token';
const BASE='http://127.0.0.1:8765';

async function request<T=any>(path:string,body?:Record<string,unknown>,allowCommandFailure=false):Promise<T>{
 const token=await SecureStore.getItemAsync(TOKEN_KEY);
 if(!token)throw new Error('Termux bridge is not paired. Pair it from Files first.');
 const response=await fetch(BASE+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(125000)});
 const data=await response.json().catch(()=>({error:'Termux bridge returned invalid JSON'}));
 if(!response.ok||(!data.ok&&!allowCommandFailure))throw new Error(data.error??('Termux bridge HTTP '+response.status));
 return data as T;
}
export async function saveTermuxBridgeToken(token:string){
 const value=token.trim();
 if(value.length<32)throw new Error('Bridge token must be at least 32 characters.');
 await SecureStore.setItemAsync(TOKEN_KEY,value,{keychainAccessible:SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY});
}
export async function clearTermuxBridgeToken(){await SecureStore.deleteItemAsync(TOKEN_KEY);}
export async function termuxHealth(){return request('/health');}
export async function termuxListFiles(path?:string){return request('/files/list',{path});}
export async function termuxReadFile(path:string){return request('/files/read',{path});}
export async function termuxWriteFile(path:string,content:string){return request('/files/write',{path,content});}
export async function termuxRun(argv:string[],cwd?:string,timeout_seconds=30){return request('/commands/run',{argv,cwd,timeout_seconds},true);}
