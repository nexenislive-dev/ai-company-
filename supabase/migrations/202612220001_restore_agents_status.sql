-- Reconcile the agents table with the current smooth-handler runtime contract.
alter table public.agents
  add column if not exists status text not null default 'idle',
  add column if not exists is_owner boolean not null default false,
  add column if not exists is_leader boolean not null default false,
  add column if not exists personality text not null default '',
  add column if not exists owner_id uuid;

update public.agents
set status = case when coalesce(active, true) then 'active' else 'idle' end;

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
