-- Obiettivi multipli (jsonb), ultima sessione opzionale, tracking progressi cliente.
-- Esegui in Supabase SQL Editor se il progetto usa già schema precedente.

alter table public.clients alter column last_session_date drop not null;

alter table public.clients drop constraint if exists clients_obiettivo_check;

alter table public.clients
  alter column obiettivo type jsonb
  using (to_jsonb(array[obiettivo::text]));

alter table public.clients alter column obiettivo set default '["perdere peso"]'::jsonb;

create table if not exists public.client_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  entry_date date,
  linked_session_id uuid references public.sessions(id) on delete set null,
  weight text,
  measures jsonb not null default '{}'::jsonb,
  photo_url text,
  note text,
  created_at timestamptz not null default now()
);

alter table public.client_progress enable row level security;

drop policy if exists "client_progress_select_own" on public.client_progress;
create policy "client_progress_select_own" on public.client_progress
for select using (auth.uid() = user_id);

drop policy if exists "client_progress_insert_own" on public.client_progress;
create policy "client_progress_insert_own" on public.client_progress
for insert with check (auth.uid() = user_id);

drop policy if exists "client_progress_update_own" on public.client_progress;
create policy "client_progress_update_own" on public.client_progress
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "client_progress_delete_own" on public.client_progress;
create policy "client_progress_delete_own" on public.client_progress
for delete using (auth.uid() = user_id);
