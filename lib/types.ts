export type AgentStatus = 'active' | 'idle' | 'busy' | 'fired';
export type AgentRole = 'client' | 'leader' | 'developer' | 'reviewer' | 'security' | 'researcher' | 'tester' | 'designer' | 'ops';
export type Agent = {
  id: string; name: string; role: AgentRole; sector: string; personality: string;
  status: AgentStatus; score: number; is_owner?: boolean; is_leader?: boolean; created_at?: string;
};
export type Message = {
  id: string; room_id: string; sender_id: string; sender_name?: string;
  content: string; kind: 'user' | 'agent' | 'system'; created_at: string;
};
export type TaskStatus = 'queued' | 'running' | 'blocked' | 'completed' | 'failed';
export type CompanyTask = {
  id: string; title: string; description: string; status: TaskStatus;
  assigned_agent?: string; result?: string; created_at: string;
};
export type CompanyFile = { id: string; name: string; path: string; size: number; created_at: string };
export type AgentVote = { id: string; target_agent: string; voter_agent: string; vote: 'retain' | 'fire'; reason?: string };
export type ToolResult = { ok: boolean; output?: string; error?: string; data?: unknown };
export type Memory = { id: string; agent_id: string; content: string; importance: number; created_at: string };
