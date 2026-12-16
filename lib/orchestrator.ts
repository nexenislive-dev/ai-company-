import { askCompany, runCompanyAction } from './ai';
import { postMessage } from './agents';
export async function orchestrateOwnerRequest(message: string) {
  await postMessage(message, 'user');
  const result = await askCompany(message, { channel: 'mobile', include_agents: true, require_review: true });
  await postMessage(result.reply, 'agent');
  return result;
}
export async function createAutonomousTask(title: string, description: string) {
  return runCompanyAction('task.create_and_orchestrate', { title, description });
}
export async function castAgentVote(targetAgentId: string, vote: 'retain'|'fire', reason: string) {
  return runCompanyAction('agents.vote', { target_agent_id: targetAgentId, vote, reason });
}
