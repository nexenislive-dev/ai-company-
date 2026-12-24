import { supabase,invokeBrain } from './supabase';
import type { Agent, Message, CompanyTask } from './types';
async function ownerId(){
 const {data,error}=await supabase.auth.getSession();
 if(error)throw new Error('Private workspace session could not be restored: '+error.message);
 if(data.session?.user?.id)return data.session.user.id;
 const {data:anonymous,error:anonymousError}=await supabase.auth.signInAnonymously();
 if(anonymousError||!anonymous.user?.id)throw new Error('Private workspace sign-in failed. Enable Anonymous Sign-Ins in Supabase Authentication settings, then reopen AI Company.');
 return anonymous.user.id;
}
export async function listAgents():Promise<Agent[]>{
 const result=await invokeBrain<{agents:Agent[]}>('agents.list');return result.agents??[];
}
export async function saveAgent(agent:Partial<Agent>&Pick<Agent,'name'|'role'|'sector'|'personality'>){
 const result=await invokeBrain<{agent:Agent}>('agents.create',agent as unknown as Record<string,unknown>);return result.agent;
}
export async function postMessage(content:string,kind:Message['kind']='user'){
 const id=await ownerId();
 const {data,error}=await supabase.from('messages').insert({owner_id:id,room_id:'company',sender_id:id,sender_name:kind==='user'?'You':'Company Agent',content,kind}).select().single();
 if(error)throw error;return data as Message;
}
export async function listMessages():Promise<Message[]>{
 const id=await ownerId();
 const {data,error}=await supabase.from('messages').select('*').eq('owner_id',id).eq('room_id','company').order('created_at',{ascending:false}).limit(150);
 if(error)throw error;return ((data??[]) as Message[]).reverse();
}
export async function listTasks():Promise<CompanyTask[]>{
 const result=await invokeBrain<{tasks:CompanyTask[]}>('tasks.list');return result.tasks??[];
}
export async function createTask(title:string,description:string){
 const id=await ownerId();
 const {data,error}=await supabase.from('tasks').insert({owner_id:id,user_id:id,title,description,status:'queued'}).select().single();
 if(error)throw error;return data as CompanyTask;
}