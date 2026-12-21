-- Edge Functions use the service_role key after validating the caller's JWT.
-- Explicit table privileges are required in addition to service_role's RLS bypass.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.agents,
  public.messages,
  public.tasks,
  public.agent_votes,
  public.agent_memories,
  public.company_backups,
  public.company_artifacts,
  public.company_worker_heartbeats,
  public.company_modules
to service_role;
grant usage, select on all sequences in schema public to service_role;
