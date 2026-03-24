-- =============================================================================
-- FitManagers — schema completo per Supabase (PostgreSQL)
-- Esegui questo script nel SQL Editor di un progetto Supabase nuovo o vuoto.
-- Richiede: estensione pgcrypto (per gen_random_uuid).
-- Dopo l'esecuzione, crea gli utenti PT da Authentication (invito / dashboard),
-- non dalla app se hai disabilitato la registrazione pubblica.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Tabelle
-- -----------------------------------------------------------------------------

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  cognome text not null,
  foto text,
  telefono text,
  obiettivo jsonb not null default '["perdere peso"]'::jsonb,
  payment_status text not null check (payment_status in ('pagato', 'in ritardo', 'da rinnovare')),
  payment_type text not null check (payment_type in ('una tantum', 'abbonamento')),
  weekly_frequency int not null default 3 check (weekly_frequency between 1 and 7),
  last_session_date date,
  payments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  date date not null,
  time time,
  note text,
  status text not null default 'completed' check (status in ('completed', 'scheduled')),
  focus text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.archived_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  client_name text not null,
  client_photo text,
  date date not null,
  time time not null,
  note text,
  reason text not null,
  archived_at timestamptz not null default now()
);

create table if not exists public.workout_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid not null unique references public.clients(id) on delete cascade,
  exercises jsonb not null default '[]'::jsonb,
  pt_notes text,
  updated_at timestamptz not null default now()
);

create table if not exists public.workout_card_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id uuid not null references public.workout_cards(id) on delete cascade,
  action text not null,
  snapshot jsonb not null,
  changed_at timestamptz not null default now()
);

create table if not exists public.workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null,
  exercises jsonb not null default '[]'::jsonb,
  note text,
  updated_at timestamptz not null default now()
);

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

-- -----------------------------------------------------------------------------
-- Indici (filtri per user_id / client_id usati dall’app)
-- -----------------------------------------------------------------------------

create index if not exists idx_clients_user_id on public.clients(user_id);
create index if not exists idx_sessions_user_id on public.sessions(user_id);
create index if not exists idx_sessions_client_id on public.sessions(client_id);
create index if not exists idx_sessions_date on public.sessions(date desc);
create index if not exists idx_archived_sessions_user_id on public.archived_sessions(user_id);
create index if not exists idx_workout_cards_user_id on public.workout_cards(user_id);
create index if not exists idx_workout_card_history_user_id on public.workout_card_history(user_id);
create index if not exists idx_workout_card_history_card_id on public.workout_card_history(card_id);
create index if not exists idx_workout_templates_user_id on public.workout_templates(user_id);
create index if not exists idx_client_progress_user_id on public.client_progress(user_id);
create index if not exists idx_client_progress_client_id on public.client_progress(client_id);

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.clients enable row level security;
alter table public.sessions enable row level security;
alter table public.archived_sessions enable row level security;
alter table public.workout_cards enable row level security;
alter table public.workout_card_history enable row level security;
alter table public.workout_templates enable row level security;
alter table public.client_progress enable row level security;

-- clients
drop policy if exists "clients_select_own" on public.clients;
create policy "clients_select_own" on public.clients
for select using (auth.uid() = user_id);

drop policy if exists "clients_insert_own" on public.clients;
create policy "clients_insert_own" on public.clients
for insert with check (auth.uid() = user_id);

drop policy if exists "clients_update_own" on public.clients;
create policy "clients_update_own" on public.clients
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "clients_delete_own" on public.clients;
create policy "clients_delete_own" on public.clients
for delete using (auth.uid() = user_id);

-- sessions
drop policy if exists "sessions_select_own" on public.sessions;
create policy "sessions_select_own" on public.sessions
for select using (auth.uid() = user_id);

drop policy if exists "sessions_insert_own" on public.sessions;
create policy "sessions_insert_own" on public.sessions
for insert with check (auth.uid() = user_id);

drop policy if exists "sessions_update_own" on public.sessions;
create policy "sessions_update_own" on public.sessions
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sessions_delete_own" on public.sessions;
create policy "sessions_delete_own" on public.sessions
for delete using (auth.uid() = user_id);

-- archived_sessions
drop policy if exists "archived_select_own" on public.archived_sessions;
create policy "archived_select_own" on public.archived_sessions
for select using (auth.uid() = user_id);

drop policy if exists "archived_insert_own" on public.archived_sessions;
create policy "archived_insert_own" on public.archived_sessions
for insert with check (auth.uid() = user_id);

-- workout_cards
drop policy if exists "workout_cards_select_own" on public.workout_cards;
create policy "workout_cards_select_own" on public.workout_cards
for select using (auth.uid() = user_id);

drop policy if exists "workout_cards_insert_own" on public.workout_cards;
create policy "workout_cards_insert_own" on public.workout_cards
for insert with check (auth.uid() = user_id);

drop policy if exists "workout_cards_update_own" on public.workout_cards;
create policy "workout_cards_update_own" on public.workout_cards
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- workout_card_history
drop policy if exists "workout_history_select_own" on public.workout_card_history;
create policy "workout_history_select_own" on public.workout_card_history
for select using (auth.uid() = user_id);

drop policy if exists "workout_history_insert_own" on public.workout_card_history;
create policy "workout_history_insert_own" on public.workout_card_history
for insert with check (auth.uid() = user_id);

-- workout_templates
drop policy if exists "workout_templates_select_own" on public.workout_templates;
create policy "workout_templates_select_own" on public.workout_templates
for select using (auth.uid() = user_id);

drop policy if exists "workout_templates_insert_own" on public.workout_templates;
create policy "workout_templates_insert_own" on public.workout_templates
for insert with check (auth.uid() = user_id);

drop policy if exists "workout_templates_update_own" on public.workout_templates;
create policy "workout_templates_update_own" on public.workout_templates
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "workout_templates_delete_own" on public.workout_templates;
create policy "workout_templates_delete_own" on public.workout_templates
for delete using (auth.uid() = user_id);

-- client_progress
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

-- =============================================================================
-- Fine schema FitManagers
-- =============================================================================
