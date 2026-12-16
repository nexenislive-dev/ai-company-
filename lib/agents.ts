import { supabase } from './supabase';
import type { Agent, Message, CompanyTask } from './types';
async function ownerId(){const {data,error}=await supabase.auth.getUser();if(error||!data.user)throw new Error('Sign in required');return data.user.id;}
export async function listAgents(): Promise<Agent[]> {
  const { data, error } = await supabase.from('agents').select('*').order('score', { ascending: false });
  if (error) throw error; return (data ?? []) as Agent[];
}
export async function saveAgent(agent: Partial<Agent> & Pick<Agent, 'name'|'role'|'sector'|'personality'>) {
  const { data, error } = await supabase.from('agents').insert({...agent,owner_id:await ownerId()}).select().single();
  if (error) throw error; return data as Agent;
}
export async function postMessage(content: string, kind: Message['kind'] = 'user') {
  const id=await ownerId();
  const { data, error } = await supabase.from('messages').insert({ owner_id:id,room_id: 'company', sender_id: id, sender_name: kind === 'user' ? 'You' : 'Company Agent', content, kind }).select().single();
  if (error) throw error; return data as Message;
}
export async function listMessages(): Promise<Message[]> {
  const { data, error } = await supabase.from('messages').select('*').eq('room_id','company').order('created_at').limit(150);
  if (error) throw error; return (data ?? []) as Message[];
}
export async function listTasks(): Promise<CompanyTask[]> {
  const { data, error } = await supabase.from('tasks').select('*').order('created_at',{ascending:false}).limit(100);
  if (error) throw error; return (data ?? []) as CompanyTask[];
}
export async function createTask(title: string, description: string) {
  const { data, error } = await supabase.from('tasks').insert({ owner_id:await ownerId(),title, description, status:'queued' }).select().single();
  if (error) throw error; return data as CompanyTask;
}
