create table if not exists public.user_roles(user_id uuid not null references auth.users(id),role text not null,primary key(user_id,role));
create or replace function public.is_logos_admin() returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.user_roles where user_id=auth.uid() and role='admin')
$$;
grant execute on function public.is_logos_admin() to authenticated;
drop policy if exists certificates_select_own_or_admin on public.certificates;
create policy certificates_select_own_or_admin on public.certificates for select to authenticated using(user_id=auth.uid() or public.is_logos_admin());
create or replace function public.issue_certificate(p_def_id text,p_member_name text,p_baptism_name text default '',p_completed_at timestamptz default now(),p_reissued_from text default null) returns public.certificates language plpgsql security definer set search_path=public as $$
declare y int:=extract(year from now())::int; n int; rec public.certificates;
begin
 if auth.uid() is null then raise exception '로그인이 필요합니다.'; end if;
 if coalesce(trim(p_member_name),'')='' then raise exception '이름이 필요합니다.'; end if;
 if p_reissued_from is not null then
  update public.certificates set status='reissued' where certificate_no=p_reissued_from and user_id=auth.uid() and status in('valid','invalid');
  if not found then raise exception '재발급할 인증서를 찾을 수 없습니다.'; end if;
 else
  select * into rec from public.certificates where user_id=auth.uid() and def_id=p_def_id and status='valid' limit 1;
  if found then return rec; end if;
 end if;
 insert into public.certificate_sequences(year,last_seq) values(y,1) on conflict(year) do update set last_seq=public.certificate_sequences.last_seq+1 returning last_seq into n;
 insert into public.certificates(certificate_no,user_id,def_id,member_name,baptism_name,completed_at,reissued_from) values('LOGOS-'||y||'-'||lpad(n::text,4,'0'),auth.uid(),p_def_id,trim(p_member_name),coalesce(p_baptism_name,''),p_completed_at,p_reissued_from) returning * into rec;
 return rec;
end $$;
revoke all on function public.issue_certificate(text,text,text,timestamptz,text) from public,anon;
grant execute on function public.issue_certificate(text,text,text,timestamptz,text) to authenticated;
