-- Attendance system initial schema
set check_function_bodies = off;

create extension if not exists "pgcrypto" with schema public;

-- Enums ---------------------------------------------------------------------
create type public.user_role as enum ('member', 'admin');
create type public.work_session_status as enum ('active', 'completed', 'needs_review');
create type public.work_session_source as enum ('app', 'manual');
create type public.work_log_action as enum ('clock_in', 'clock_out', 'manual_adjust');

-- Helper functions ----------------------------------------------------------
create or replace function public.trigger_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

create or replace function public.trigger_set_session_duration()
returns trigger
language plpgsql
as $$
begin
  if new.clock_out_at is not null then
    new.duration_minutes := greatest(0, floor(extract(epoch from (new.clock_out_at - new.clock_in_at)) / 60)::int);
    if new.status = 'active' then
      new.status := 'completed';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.trigger_prevent_clock_out_override()
returns trigger
language plpgsql
as $$
begin
  if old.clock_out_at is not null and (new.clock_out_at is distinct from old.clock_out_at) then
    raise exception 'Clock-out already recorded for this session';
  end if;
  return new;
end;
$$;

create or replace function public.trigger_set_work_log_created_by()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.created_by is null then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', new.email))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

-- Tables --------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role public.user_role not null default 'member',
  created_at timestamptz not null default timezone('utc', now()),
  last_active_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

comment on column public.users.email is 'Shadow copy of auth.users.email for join convenience (maintained via trigger or sync job).';

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from public.users u where u.id = auth.uid() and u.role = 'admin'
  );
$$;

create table if not exists public.work_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  clock_in_at timestamptz not null default timezone('utc', now()),
  clock_out_at timestamptz,
  duration_minutes integer,
  status public.work_session_status not null default 'active',
  source public.work_session_source not null default 'app',
  location jsonb,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.work_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.work_sessions(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  action public.work_log_action not null,
  delta_minutes integer,
  note text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

-- Triggers ------------------------------------------------------------------
create trigger set_users_updated_at
before update on public.users
for each row execute function public.trigger_set_updated_at();

create trigger set_work_sessions_updated_at
before update on public.work_sessions
for each row execute function public.trigger_set_updated_at();

create trigger set_work_session_duration
before update on public.work_sessions
for each row execute function public.trigger_set_session_duration();

create trigger prevent_clock_out_override
before update on public.work_sessions
for each row execute function public.trigger_prevent_clock_out_override();

create trigger set_work_logs_created_by
before insert on public.work_logs
for each row execute function public.trigger_set_work_log_created_by();

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- View ----------------------------------------------------------------------
create or replace view public.v_user_today_sessions as
select ws.*, u.display_name, u.role
from public.work_sessions ws
join public.users u on ws.user_id = u.id
where ws.clock_in_at >= date_trunc('day', timezone('Asia/Seoul', now())) AT TIME ZONE 'Asia/Seoul';

-- Indexes -------------------------------------------------------------------
create index if not exists idx_work_sessions_user_clock_in
  on public.work_sessions (user_id, clock_in_at desc);

create index if not exists idx_work_sessions_status_active
  on public.work_sessions (status)
  where status = 'active';

create index if not exists idx_work_logs_session_created_at
  on public.work_logs (session_id, created_at);

-- Row Level Security --------------------------------------------------------
alter table public.users enable row level security;
alter table public.work_sessions enable row level security;
alter table public.work_logs enable row level security;

create policy "Users can view own profile" on public.users
  for select using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile" on public.users
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

create policy "Users can insert their profile" on public.users
  for insert with check (auth.uid() = id or public.is_admin());

create policy "Users can view own sessions" on public.work_sessions
  for select using (user_id = auth.uid() or public.is_admin());

create policy "Users manage own sessions" on public.work_sessions
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy "Users can view related logs" on public.work_logs
  for select using (
    user_id = auth.uid()
    or session_id in (
      select id from public.work_sessions ws
      where ws.user_id = auth.uid() or public.is_admin()
    )
  );

create policy "Users can insert logs for own sessions" on public.work_logs
  for insert with check (
    (user_id = auth.uid() and session_id in (
      select id from public.work_sessions ws where ws.user_id = auth.uid()
    ))
    or public.is_admin()
  );

create policy "Admins manage logs" on public.work_logs
  for all using (public.is_admin())
  with check (public.is_admin());

-- Materialized metrics placeholder ------------------------------------------
create materialized view if not exists public.mv_weekly_user_hours as
select
  user_id,
  date_trunc('week', clock_in_at) as week_start,
  coalesce(sum(duration_minutes), 0) as total_minutes
from public.work_sessions
where clock_out_at is not null
  and status <> 'needs_review'
group by user_id, date_trunc('week', clock_in_at);

create index if not exists idx_mv_weekly_user_hours_user_week
  on public.mv_weekly_user_hours (user_id, week_start desc);
