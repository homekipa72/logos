-- Logos: 선택적 계정 연결 및 관리자 사용 현황
-- Supabase SQL Editor에서 한 번 실행하세요.
-- 이 스키마는 개인별 데이터만 동기화합니다. 공동체 기능은 포함하지 않습니다.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table if not exists public.user_app_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_name text not null check (event_name in (
    'app_open', 'reading_progress_updated', 'meditation_saved', 'verse_meditation_saved'
  )),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_events_user_created_idx
  on public.activity_events(user_id, created_at desc);
create index if not exists activity_events_created_idx
  on public.activity_events(created_at desc);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_logos on auth.users;
create trigger on_auth_user_created_logos
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

create or replace function public.is_logos_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_app_data enable row level security;
alter table public.activity_events enable row level security;

-- Explicit grants for the browser's authenticated Supabase client; RLS still
-- restricts every row to its owner or an authorized administrator.
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update on public.user_app_data to authenticated;
grant insert, select on public.activity_events to authenticated;
revoke all on public.profiles, public.user_roles, public.user_app_data, public.activity_events from anon;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_logos_admin());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "user_roles_select_self_or_admin" on public.user_roles;
create policy "user_roles_select_self_or_admin" on public.user_roles
  for select to authenticated using (user_id = auth.uid() or public.is_logos_admin());
-- No client insert/update/delete policy for user_roles. Assign administrators only in SQL Editor.

drop policy if exists "user_app_data_select_own" on public.user_app_data;
create policy "user_app_data_select_own" on public.user_app_data
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "user_app_data_insert_own" on public.user_app_data;
create policy "user_app_data_insert_own" on public.user_app_data
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "user_app_data_update_own" on public.user_app_data;
create policy "user_app_data_update_own" on public.user_app_data
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "activity_events_insert_own" on public.activity_events;
create policy "activity_events_insert_own" on public.activity_events
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "activity_events_select_admin" on public.activity_events;
create policy "activity_events_select_admin" on public.activity_events
  for select to authenticated using (public.is_logos_admin());

create or replace function public.admin_dashboard_summary()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare result jsonb;
begin
  if not public.is_logos_admin() then
    raise exception '관리자 권한이 필요합니다.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'total_users', (select count(*) from auth.users),
    'active_today', (select count(distinct user_id) from public.activity_events where created_at >= date_trunc('day', now())),
    'active_7d', (select count(distinct user_id) from public.activity_events where created_at >= now() - interval '7 days'),
    'active_30d', (select count(distinct user_id) from public.activity_events where created_at >= now() - interval '30 days')
  ) into result;
  return result;
end;
$$;

create or replace function public.admin_user_overview(p_limit integer default 100)
returns table (
  user_id uuid,
  email text,
  display_name text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  last_activity_at timestamptz,
  events_30d bigint
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_logos_admin() then
    raise exception '관리자 권한이 필요합니다.' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, p.display_name, u.created_at, u.last_sign_in_at,
      max(e.created_at) as last_activity_at,
      count(e.id) filter (where e.created_at >= now() - interval '30 days') as events_30d
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.activity_events e on e.user_id = u.id
    group by u.id, u.email, p.display_name, u.created_at, u.last_sign_in_at
    order by coalesce(max(e.created_at), u.last_sign_in_at, u.created_at) desc
    limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;

revoke all on function public.admin_dashboard_summary() from public, anon;
revoke all on function public.admin_user_overview(integer) from public, anon;
revoke all on function public.is_logos_admin() from public, anon;
grant execute on function public.admin_dashboard_summary() to authenticated;
grant execute on function public.admin_user_overview(integer) to authenticated;
grant execute on function public.is_logos_admin() to authenticated;

-- 관리자 계정 지정: 먼저 Supabase Auth에서 해당 이메일로 한 번 로그인한 뒤,
-- 아래 YOUR_ADMIN_EMAIL을 실제 이메일로 바꾸어 SQL Editor에서 실행하세요.
-- insert into public.user_roles (user_id, role)
-- select id, 'admin' from auth.users where lower(email) = lower('YOUR_ADMIN_EMAIL')
-- on conflict (user_id, role) do nothing;
-- 개인정보를 제외한 앱 오류 기록 테이블
create table if not exists public.client_error_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  operation text not null check (operation in (
    'sync',
    'activity_log',
    'login',
    'initialization',
    'admin_dashboard'
  )),
  error_code text,
  created_at timestamptz not null default now()
);

create index if not exists client_error_events_created_idx
  on public.client_error_events(created_at desc);

create index if not exists client_error_events_user_created_idx
  on public.client_error_events(user_id, created_at desc);

alter table public.client_error_events enable row level security;

grant insert, select on public.client_error_events to authenticated;
revoke all on public.client_error_events from anon;

drop policy if exists "client_error_events_insert_own"
  on public.client_error_events;

create policy "client_error_events_insert_own"
  on public.client_error_events
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "client_error_events_select_admin"
  on public.client_error_events;

create policy "client_error_events_select_admin"
  on public.client_error_events
  for select to authenticated
  using (public.is_logos_admin());
create table if not exists public.certificate_sequences(year int primary key,last_seq int not null default 0);
create table if not exists public.certificates(certificate_no text primary key,user_id uuid not null references auth.users(id),def_id text not null,member_name text not null,baptism_name text not null default '',status text not null default 'valid' check(status in('valid','invalid','reissued')),issued_at timestamptz not null default now(),completed_at timestamptz,reissued_from text references public.certificates(certificate_no));
create unique index if not exists certificates_one_valid_idx on public.certificates(user_id,def_id) where status='valid';
alter table public.certificates enable row level security;
alter table public.certificate_sequences enable row level security;
grant select on public.certificates to authenticated;
drop policy if exists certificates_select_own_or_admin on public.certificates;
drop policy if exists certificates_select_own_or_admin on public.certificates;
create policy certificates_select_own_or_admin on public.certificates for select to authenticated using(user_id=auth.uid() or public.is_logos_admin());
create or replace function public.issue_certificate(p_def_id text,p_member_name text,p_baptism_name text default '',p_completed_at timestamptz default now(),p_reissued_from text default null) returns public.certificates language plpgsql security definer set search_path=public as $$
declare y int:=extract(year from now())::int; n int; rec public.certificates;
begin
 if auth.uid() is null then raise exception '로그인이 필요합니다.'; end if;
 select * into rec from public.certificates where user_id=auth.uid() and def_id=p_def_id and status='valid' limit 1;
 if found and p_reissued_from is null then return rec; end if;
 insert into public.certificate_sequences(year,last_seq) values(y,1) on conflict(year) do update set last_seq=public.certificate_sequences.last_seq+1 returning last_seq into n;
 insert into public.certificates(certificate_no,user_id,def_id,member_name,baptism_name,completed_at,reissued_from) values('LOGOS-'||y||'-'||lpad(n::text,4,'0'),auth.uid(),p_def_id,p_member_name,coalesce(p_baptism_name,''),p_completed_at,p_reissued_from) returning * into rec;
 if p_reissued_from is not null then update public.certificates set status='reissued' where certificate_no=p_reissued_from and user_id=auth.uid(); end if;
 return rec;
end $$;
revoke all on function public.issue_certificate(text,text,text,timestamptz,text) from public,anon;
grant execute on function public.issue_certificate(text,text,text,timestamptz,text) to authenticated;
