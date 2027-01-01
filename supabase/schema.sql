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
alter table public.registrations enable row level security;

revoke all on table public.content from anon, authenticated;
revoke all on table public.staff from anon, authenticated;
revoke all on table public.sessions from anon, authenticated;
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

-- 8. Durable rate limits ------------------------------------------------------
-- Fixed-window counters shared by every Worker isolate. The server hashes the
-- rate-limit key (IP / email / pass code) before calling hit_rate_limit.

create table if not exists public.rate_limits (
  key text primary key,
  count integer not null default 0,
  reset_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists rate_limits_reset_idx on public.rate_limits (reset_at);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from anon, authenticated;

create or replace function public.hit_rate_limit(
  p_key text,
  p_window_ms bigint,
  p_max integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_count integer;
  v_reset timestamptz;
begin
  if p_max <= 0 or p_window_ms <= 0 then
    return false;
  end if;

  insert into public.rate_limits as rl (key, count, reset_at, updated_at)
  values (p_key, 0, v_now + make_interval(secs => p_window_ms / 1000.0), v_now)
  on conflict (key) do nothing;

  select rl.count, rl.reset_at
    into v_count, v_reset
    from public.rate_limits rl
    where rl.key = p_key
    for update;

  if v_reset <= v_now then
    v_count := 0;
    v_reset := v_now + make_interval(secs => p_window_ms / 1000.0);
  end if;

  if v_count >= p_max then
    update public.rate_limits
      set reset_at = v_reset, updated_at = v_now
      where key = p_key;
    if random() < 0.02 then
      delete from public.rate_limits where reset_at < v_now - interval '1 day';
    end if;
    return false;
  end if;

  update public.rate_limits
    set count = v_count + 1, reset_at = v_reset, updated_at = v_now
    where key = p_key;
  return true;
end;
$$;

revoke all on function public.hit_rate_limit(text, bigint, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, bigint, integer) to service_role;

-- 9. Atomic team invite join --------------------------------------------------
-- Locks the registration row so concurrent joins cannot overwrite teammates
-- or exceed the team size.

create or replace function public.join_team_teammate(
  p_registration_id uuid,
  p_name text,
  p_email text,
  p_max_teammates integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  reg public.registrations;
  arr jsonb;
  next_arr jsonb;
begin
  select * into reg
    from public.registrations
    where id = p_registration_id
    for update;
  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  arr := coalesce(reg.teammates, '[]'::jsonb);

  if lower(reg.email) = lower(p_email) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  if exists (
    select 1
      from jsonb_array_elements(arr) e
      where lower(coalesce(e ->> 'email', '')) = lower(p_email)
  ) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  if jsonb_array_length(arr) >= greatest(p_max_teammates, 0) then
    return jsonb_build_object('status', 'full');
  end if;

  next_arr := arr || jsonb_build_array(
    jsonb_build_object('name', p_name, 'email', lower(p_email))
  );

  update public.registrations
    set teammates = next_arr
    where id = p_registration_id;

  return jsonb_build_object('status', 'ok', 'teammates', next_arr);
end;
$$;

revoke all on function public.join_team_teammate(uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.join_team_teammate(uuid, text, text, integer) to service_role;
