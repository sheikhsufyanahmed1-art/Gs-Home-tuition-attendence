-- Run ONCE in Supabase > SQL Editor for the existing GS Tuition project.
-- Creates one private JSON snapshot per signed-in user. Existing students,
-- attendance and fee tables are NOT dropped or modified.
create table if not exists public.tuition_app_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.tuition_app_data enable row level security;
drop policy if exists "Users can read own tuition app data" on public.tuition_app_data;
create policy "Users can read own tuition app data"
  on public.tuition_app_data for select
  using (auth.uid() = user_id);
drop policy if exists "Users can insert own tuition app data" on public.tuition_app_data;
create policy "Users can insert own tuition app data"
  on public.tuition_app_data for insert
  with check (auth.uid() = user_id);
drop policy if exists "Users can update own tuition app data" on public.tuition_app_data;
create policy "Users can update own tuition app data"
  on public.tuition_app_data for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
