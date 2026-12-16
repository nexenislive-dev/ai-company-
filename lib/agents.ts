import { supabase } from './supabase';
import type { Agent, Message, CompanyTask } from './types';
export async function listAgents(): Promise<Agent[]> {
  const { data, error } = await supabase.from('agents').select('*').order('score', { ascending: false });
  if (error) throw error; return (data ?? []) as Agent[];
}
export async function saveAgent(agent: Partial<Agent> & Pick<Agent, 'name'|'role'|'sector'|'personality'>) {
  const { data, error } = await supabase.from('agents').upsert(agent).select().single();
  if (error) throw error; return data as Agent;
}
export async function postMessage(content: string, kind: Message['kind'] = 'user') {
  const { data, error } = await supabase.from('messages').insert({ room_id: 'company', sender_id: kind === 'user' ? 'owner' : 'system', sender_name: kind === 'user' ? 'You' : 'System', content, kind }).select().single();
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
  const { data, error } = await supabase.from('tasks').insert({ title, description, status:'queued' }).select().single();
  if (error) throw error; return data as CompanyTask;
}
