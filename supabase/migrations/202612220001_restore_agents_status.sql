-- Restore the agents.status field expected by smooth-handler on older installations.
alter table public.agents
  add column if not exists status text not null default 'idle';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.agents'::regclass
      and conname = 'agents_status_check'
  ) then
    alter table public.agents
      add constraint agents_status_check
      check (status in ('active', 'idle', 'busy', 'fired'));
  end if;
end
$$;

create index if not exists agents_owner_status_idx
  on public.agents(owner_id, status);

notify pgrst, 'reload schema';
