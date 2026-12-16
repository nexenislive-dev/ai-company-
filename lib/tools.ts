import { invokeBrain } from './supabase';
import type { ToolResult } from './types';
export async function executeCode(language: string, code: string, stdin = ''): Promise<ToolResult> {
  try { return await invokeBrain<ToolResult>('tools.execute', { language, code, stdin }); }
  catch (e) { return { ok:false, error: e instanceof Error ? e.message : String(e) }; }
}
export async function searchWeb(query: string): Promise<ToolResult> {
  try { return await invokeBrain<ToolResult>('tools.search', { query }); }
  catch (e) { return { ok:false, error: e instanceof Error ? e.message : String(e) }; }
}
export async function auditCode(code: string, language = 'typescript'): Promise<ToolResult> {
  try { return await invokeBrain<ToolResult>('security.audit', { code, language }); }
  catch (e) { return { ok:false, error: e instanceof Error ? e.message : String(e) }; }
}

export async function scrapeWeb(url: string): Promise<ToolResult> {
  try { return await invokeBrain<ToolResult>('tools.scrape', { url }); }
  catch (e) { return { ok:false, error: e instanceof Error ? e.message : String(e) }; }
}
