create extension if not exists pgcrypto;
create table if not exists public.agents (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete cascade,
 name text not null, role text not null, sector text not null default 'general',
 personality text not null default '', status text not null default 'idle' check(status in ('active','idle','busy','fired')),
 score numeric not null default 50, is_owner boolean not null default false, is_leader boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.messages (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete cascade,
 room_id text not null default 'company', sender_id text not null, sender_name text,
 content text not null, kind text not null check(kind in ('user','agent','system')), created_at timestamptz not null default now()
);
create table if not exists public.tasks (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete cascade,
 title text not null, description text not null default '',
 status text not null default 'queued' check(status in ('queued','running','blocked','completed','failed')),
 assigned_agent uuid references public.agents(id) on delete set null, result text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.agent_votes (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete cascade,
 target_agent uuid references public.agents(id) on delete cascade, voter_agent text not null,
 vote text not null check(vote in ('retain','fire')), reason text, created_at timestamptz not null default now()
);
create table if not exists public.agent_memories (
 id uuid primary key default gen_random_uuid(), owner_id uuid references auth.users(id) on delete cascade,
 agent_id uuid references public.agents(id) on delete cascade, content text not null,
 importance int not null default 1, created_at timestamptz not null default now()
);
alter table public.agents add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.agents add column if not exists is_owner boolean not null default false;
alter table public.agents add column if not exists is_leader boolean not null default false;
alter table public.messages add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.messages add column if not exists room_id text not null default 'company';
alter table public.tasks add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.tasks add column if not exists updated_at timestamptz not null default now();
alter table public.agent_votes add column if not exists owner_id uuid references auth.users(id) on delete cascade;
alter table public.agent_memories add column if not exists owner_id uuid references auth.users(id) on delete cascade;
create index if not exists messages_owner_room_created_idx on public.messages(owner_id,room_id,created_at);
create index if not exists tasks_owner_status_created_idx on public.tasks(owner_id,status,created_at);
create index if not exists agents_owner_score_idx on public.agents(owner_id,score desc);
alter table public.agents enable row level security;
alter table public.messages enable row level security;
alter table public.tasks enable row level security;
alter table public.agent_votes enable row level security;
alter table public.agent_memories enable row level security;
do $policy$
declare p record;
begin
 for p in select policyname,tablename from pg_policies where schemaname='public' and tablename in ('agents','messages','tasks','agent_votes','agent_memories','company_backups')
 loop execute format('drop policy if exists %I on public.%I',p.policyname,p.tablename); end loop;
end $policy$;
drop policy if exists "service role full access agents" on public.agents;
drop policy if exists "service role full access messages" on public.messages;
drop policy if exists "service role full access tasks" on public.tasks;
drop policy if exists "service role full access votes" on public.agent_votes;
drop policy if exists "service role full access memories" on public.agent_memories;
drop policy if exists "owner manages agents" on public.agents;
create policy "owner manages agents" on public.agents for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists "owner manages messages" on public.messages;
create policy "owner manages messages" on public.messages for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists "owner manages tasks" on public.tasks;
create policy "owner manages tasks" on public.tasks for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists "owner manages votes" on public.agent_votes;
create policy "owner manages votes" on public.agent_votes for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
drop policy if exists "owner manages memories" on public.agent_memories;
create policy "owner manages memories" on public.agent_memories for all to authenticated using(auth.uid()=owner_id) with check(auth.uid()=owner_id);
insert into storage.buckets(id,name,public) values('company-files','company-files',false) on conflict(id) do nothing;
drop policy if exists "owner manages company files" on storage.objects;
create policy "owner manages company files" on storage.objects for all to authenticated
using(bucket_id='company-files' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='company-files' and (storage.foldername(name))[1]=auth.uid()::text);
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; when undefined_object then null;
end $$;

alter table public.agents add column if not exists is_leader boolean not null default false;
create unique index if not exists agent_votes_one_per_voter_idx on public.agent_votes(owner_id,target_agent,voter_agent);

create table if not exists public.company_backups (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 storage_path text not null,
 size_bytes bigint not null default 0,
 created_at timestamptz not null default now()
);
create index if not exists company_backups_owner_created_idx on public.company_backups(owner_id,created_at desc);
alter table public.company_backups enable row level security;
drop policy if exists "owner reads backups" on public.company_backups;
create policy "owner reads backups" on public.company_backups for select to authenticated using(auth.uid()=owner_id);
drop policy if exists "owner creates backups" on public.company_backups;
create policy "owner creates backups" on public.company_backups for insert to authenticated with check(auth.uid()=owner_id);
create or replace function public.restore_owner_snapshot(p_owner_id uuid,p_snapshot jsonb)
returns void language plpgsql security definer set search_path=public as $$
begin
 delete from public.tasks where owner_id=p_owner_id;
 delete from public.agent_votes where owner_id=p_owner_id;
 delete from public.agent_memories where owner_id=p_owner_id;
 delete from public.messages where owner_id=p_owner_id;
 delete from public.agents where owner_id=p_owner_id;
 insert into public.agents select * from jsonb_populate_recordset(null::public.agents,p_snapshot->'agents') where owner_id=p_owner_id;
 insert into public.messages select * from jsonb_populate_recordset(null::public.messages,p_snapshot->'messages') where owner_id=p_owner_id;
 insert into public.tasks select * from jsonb_populate_recordset(null::public.tasks,p_snapshot->'tasks') where owner_id=p_owner_id;
 insert into public.agent_votes select * from jsonb_populate_recordset(null::public.agent_votes,p_snapshot->'agent_votes') where owner_id=p_owner_id;
 insert into public.agent_memories select * from jsonb_populate_recordset(null::public.agent_memories,p_snapshot->'agent_memories') where owner_id=p_owner_id;
end $$;
revoke all on function public.restore_owner_snapshot(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.restore_owner_snapshot(uuid,jsonb) to service_role;

create table if not exists public.company_artifacts (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 task_id uuid references public.tasks(id) on delete set null,
 name text not null,
 kind text not null default 'file',
 storage_path text not null,
 mime_type text not null default 'application/octet-stream',
 size_bytes bigint not null default 0,
 created_at timestamptz not null default now()
);
create index if not exists company_artifacts_owner_created_idx on public.company_artifacts(owner_id,created_at desc);
alter table public.company_artifacts enable row level security;
drop policy if exists "owner reads artifacts" on public.company_artifacts;
create policy "owner reads artifacts" on public.company_artifacts for select to authenticated using(auth.uid()=owner_id);

create table if not exists public.company_worker_heartbeats (
 worker_name text primary key,
 last_seen timestamptz not null default now(),
 status text not null default 'online',
 details jsonb not null default '{}'::jsonb
);
alter table public.company_worker_heartbeats enable row level security;
