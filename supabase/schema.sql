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

-- 4. Student accounts --------------------------------------------------------

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  reg_number text not null,
  phone text not null,
  email text not null,
  year text not null,
  password_hash text not null,
  fee_paid boolean not null default false,
  fee_paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.students
  add column if not exists fee_paid boolean not null default false;
alter table public.students
  add column if not exists fee_paid_at timestamptz;

create unique index if not exists students_email_lower_idx
  on public.students (lower(email));
create unique index if not exists students_reg_number_idx
  on public.students (reg_number);

-- 5. Student sessions --------------------------------------------------------

create table if not exists public.student_sessions (
  token_hash text primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists student_sessions_student_idx
  on public.student_sessions (student_id);
create index if not exists student_sessions_expires_idx
  on public.student_sessions (expires_at);

-- 6. Event registrations -----------------------------------------------------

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
  created_at timestamptz not null default now(),
  student_id uuid references public.students(id) on delete set null
);

alter table public.registrations
  add column if not exists student_id uuid references public.students(id) on delete set null;

create unique index if not exists registrations_event_email_idx
  on public.registrations (event_slug, email);
create unique index if not exists registrations_event_regno_idx
  on public.registrations (event_slug, reg_number);
create unique index if not exists registrations_event_student_idx
  on public.registrations (event_slug, student_id);
create index if not exists registrations_student_idx
  on public.registrations (student_id);
create index if not exists registrations_event_created_idx
  on public.registrations (event_slug, created_at desc);
create index if not exists registrations_phone_idx
  on public.registrations (phone);

-- 6b. Capacity / pause guard -------------------------------------------------
-- Serialises inserts per event with a transaction advisory lock and re-checks
-- the event capacity and pause switch from the content document. This closes
-- the check-then-insert race where two requests could take the last seat.

create or replace function public.enforce_event_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  doc jsonb;
  ev jsonb;
  cap integer;
  paused boolean;
  taken bigint;
begin
  if new.student_id is not null then
    if not exists (
      select 1 from public.students s
      where s.id = new.student_id and s.fee_paid
    ) then
      raise exception 'FEE_NOT_PAID' using errcode = 'P0001';
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtext('registration:' || new.event_slug));

  select c.data into doc from public.content c where c.key = 'content';
  if doc is not null then
    paused := coalesce((doc -> 'controls' ->> 'registrationsPaused')::boolean, false);
    if paused then
      raise exception 'REGISTRATIONS_PAUSED' using errcode = 'P0001';
    end if;

    select e into ev
      from jsonb_array_elements(coalesce(doc -> 'events', '[]'::jsonb)) e
      where e ->> 'slug' = new.event_slug
      limit 1;

    if ev is not null then
      cap := coalesce((ev ->> 'capacity')::integer, 0);
      if cap > 0 then
        select count(*) into taken
          from public.registrations r
          where r.event_slug = new.event_slug;
        if taken >= cap then
          raise exception 'EVENT_FULL' using errcode = 'P0001';
        end if;
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_event_rules() from public, anon, authenticated;

drop trigger if exists registrations_event_rules on public.registrations;
create trigger registrations_event_rules
before insert on public.registrations
for each row execute function public.enforce_event_rules();

-- 7. Lock everything down ----------------------------------------------------
-- RLS with no policies blocks anon/authenticated. The server uses the service
-- role key, which bypasses RLS. Direct table access is revoked as well.

alter table public.content enable row level security;
alter table public.staff enable row level security;
alter table public.sessions enable row level security;
alter table public.students enable row level security;
alter table public.student_sessions enable row level security;
alter table public.registrations enable row level security;

revoke all on table public.content from anon, authenticated;
revoke all on table public.staff from anon, authenticated;
revoke all on table public.sessions from anon, authenticated;
revoke all on table public.students from anon, authenticated;
revoke all on table public.student_sessions from anon, authenticated;
revoke all on table public.registrations from anon, authenticated;

-- 7. Admin activity log -------------------------------------------------------
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  actor_name text not null,
  actor_username text not null,
  actor_role text not null,
  action text not null,
  target text not null default '',
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists activity_log_created_idx on public.activity_log (created_at desc);

alter table public.activity_log enable row level security;
revoke all on table public.activity_log from anon, authenticated;
