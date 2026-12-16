import { invokeBrain } from './supabase';
export type BrainReply = { reply: string; provider?: string; agent?: string; usage?: unknown };
export async function askCompany(message: string, context: Record<string, unknown> = {}) {
  return invokeBrain<BrainReply>('chat', { message, context });
}
export async function runCompanyAction(action: string, payload: Record<string, unknown> = {}) {
  return invokeBrain(action, payload);
}
