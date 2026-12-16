-- Supabase-native module catalogue and task execution support.
-- This stores approved package metadata only; it does not install or execute NPM packages.
create table if not exists public.company_modules (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  package text not null check (package in ('lodash','dayjs','zod','uuid','date-fns','nanoid','marked','yaml')),
  version text not null default 'latest',
  installed_at timestamptz not null default now(),
  unique(owner_id, package)
);
create index if not exists company_modules_owner_idx on public.company_modules(owner_id);
alter table public.company_modules enable row level security;
drop policy if exists "owner manages company modules" on public.company_modules;
create policy "owner manages company modules" on public.company_modules
  for all to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Add updated_at for existing deployments where the original schema predates task execution.
alter table public.tasks add column if not exists updated_at timestamptz not null default now();
