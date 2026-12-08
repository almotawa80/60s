-- 2026-12-03 (Khalid «نفذ», like Seesaw): student logins last a year and renew on every app open. APPLIED.
alter table public.student_sessions alter column expires_at set default (now() + interval '365 days');
update public.student_sessions set expires_at = now() + interval '365 days' where expires_at > now() and expires_at < now() + interval '365 days';
create or replace function public.student_touch(p_token uuid) returns void
language sql security definer set search_path = '' as $$
  update public.student_sessions set expires_at = now() + interval '365 days'
   where token = p_token and expires_at > now() and expires_at < now() + interval '364 days';
$$;
revoke all on function public.student_touch(uuid) from public;
grant execute on function public.student_touch(uuid) to anon, authenticated;
