create table if not exists public.certificate_sequences(year int primary key,last_seq int not null default 0);
create table if not exists public.certificates(certificate_no text primary key,user_id uuid not null references auth.users(id),def_id text not null,member_name text not null,baptism_name text not null default '',status text not null default 'valid' check(status in('valid','invalid','reissued')),issued_at timestamptz not null default now(),completed_at timestamptz,reissued_from text references public.certificates(certificate_no));
create unique index if not exists certificates_one_valid_idx on public.certificates(user_id,def_id) where status='valid';
alter table public.certificates enable row level security;
alter table public.certificate_sequences enable row level security;
grant select on public.certificates to authenticated;
drop policy if exists certificates_select_own_or_admin on public.certificates;
create table if not exists public.user_roles(user_id uuid not null references auth.users(id) on delete cascade,role text not null check(role in('admin')),created_at timestamptz not null default now(),primary key(user_id,role));
create or replace function public.is_logos_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=auth.uid() and role='admin') $$;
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
