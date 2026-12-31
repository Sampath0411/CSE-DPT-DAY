-- CSE 2K27 schema for Supabase Postgres.
-- Run once in Supabase Dashboard > SQL Editor, or apply with the Management API.
-- All access goes through the Next.js server using the service role key.
-- Row Level Security is enabled with no public policies, so anon/public keys
-- cannot read or write any of these tables.

create extension if not exists pgcrypto;

-- 1. Site content (one JSON document under key 'content') --------------------

create table if not exists public.content (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Staff accounts (main admin + organizers) --------------------------------

create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  name text not null,
  role text not null check (role in ('admin', 'organizer')),
  password_hash text not null,
  active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists staff_username_lower_idx
  on public.staff (lower(username));

-- 3. Login sessions ----------------------------------------------------------

create table if not exists public.sessions (
  token_hash text primary key,
  staff_id uuid not null references public.staff(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_staff_idx on public.sessions (staff_id);
create index if not exists sessions_expires_idx on public.sessions (expires_at);

-- 4. Event registrations -----------------------------------------------------

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_slug text not null,
  pass_code text not null unique,
  full_name text not null,
  reg_number text not null,
  phone text not null,
  email text not null,
  year text not null,
  team_name text,
  teammates jsonb not null default '[]'::jsonb,
  checked_in_at timestamptz,
  qr_sent_at timestamptz,
  qr_sent_via text,
  created_at timestamptz not null default now()
);

create unique index if not exists registrations_event_email_idx
  on public.registrations (event_slug, email);
create unique index if not exists registrations_event_regno_idx
  on public.registrations (event_slug, reg_number);
create index if not exists registrations_event_created_idx
  on public.registrations (event_slug, created_at desc);
create index if not exists registrations_phone_idx
  on public.registrations (phone);

-- 5. Lock everything down ----------------------------------------------------
-- RLS with no policies blocks anon/authenticated. The server uses the service
-- role key, which bypasses RLS. Direct table access is revoked as well.

alter table public.content enable row level security;
alter table public.staff enable row level security;
alter table public.sessions enable row level security;
alter table public.registrations enable row level security;

revoke all on table public.content from anon, authenticated;
revoke all on table public.staff from anon, authenticated;
revoke all on table public.sessions from anon, authenticated;
revoke all on table public.registrations from anon, authenticated;
