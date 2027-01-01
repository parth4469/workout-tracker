-- ============================================================================
-- KINETIC REFERENCE POSTGRESQL SCHEMA (SUPABASE)
-- Synced with live project lhjozkgtnwumbjlsnqcl.
-- Four core tables with updated_at triggers and strict per-user RLS policies.
-- ============================================================================

create extension if not exists pgcrypto;

-- Shared updated_at trigger function (pinned search_path for security)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

-- Restrict event trigger helper from public/anon/authenticated RPC if present
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 1. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  email text not null default '',
  unit text not null default 'kg' check (unit = any (array['kg'::text, 'lb'::text])),
  age integer,
  height_cm numeric,
  weight numeric,
  experience text,
  goal text,
  weekly_target integer,
  equipment jsonb not null default '[]'::jsonb,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_own_all" on public.profiles;
create policy "profiles_own_all"
  on public.profiles for all
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ----------------------------------------------------------------------------
-- 2. USER SNAPSHOTS (Optimistic revisioned v2 training snapshot)
-- ----------------------------------------------------------------------------
create table if not exists public.user_snapshots (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 2,
  revision integer not null default 1,
  snapshot jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_snapshots_updated_at on public.user_snapshots;
create trigger trg_user_snapshots_updated_at
  before update on public.user_snapshots
  for each row
  execute function public.set_updated_at();

alter table public.user_snapshots enable row level security;

drop policy if exists "user_snapshots_own_all" on public.user_snapshots;
create policy "user_snapshots_own_all"
  on public.user_snapshots for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 3. DAILY ACTIVITIES (Daily steps, NEAT & aggregated distance summary)
-- ----------------------------------------------------------------------------
create table if not exists public.daily_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date_key text not null,
  steps integer not null default 0,
  distance_m numeric not null default 0,
  active_calories numeric not null default 0,
  source text not null default 'web',
  updated_at timestamptz not null default now(),
  constraint daily_activities_user_id_date_key_key unique (user_id, date_key)
);

drop trigger if exists trg_daily_activities_updated_at on public.daily_activities;
create trigger trg_daily_activities_updated_at
  before update on public.daily_activities
  for each row
  execute function public.set_updated_at();

alter table public.daily_activities enable row level security;

drop policy if exists "daily_activities_own_all" on public.daily_activities;
create policy "daily_activities_own_all"
  on public.daily_activities for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 4. ACTIVITY SESSIONS (Outdoor GPS runs, walks & tracked route sessions)
-- ----------------------------------------------------------------------------
create table if not exists public.activity_sessions (
  id uuid primary key default gen_random_uuid(),
  client_session_id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  activity_type text not null default 'walk',
  date_key text not null,
  started_at timestamptz not null,
  ended_at timestamptz,
  duration_sec integer not null default 0,
  distance_m numeric not null default 0,
  avg_pace_sec_per_km integer,
  calories numeric not null default 0,
  steps integer,
  route_geojson jsonb,
  source text not null default 'capacitor_gps',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_sessions_user_id_client_session_id_key unique (user_id, client_session_id)
);

create index if not exists idx_activity_sessions_user_date
  on public.activity_sessions (user_id, date_key desc, started_at desc);

drop trigger if exists trg_activity_sessions_updated_at on public.activity_sessions;
create trigger trg_activity_sessions_updated_at
  before update on public.activity_sessions
  for each row
  execute function public.set_updated_at();

alter table public.activity_sessions enable row level security;

drop policy if exists "activity_sessions_own_all" on public.activity_sessions;
create policy "activity_sessions_own_all"
  on public.activity_sessions for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
