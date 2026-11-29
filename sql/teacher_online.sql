-- v613 (Khalid 2026-11-29): green dot in admin «الحسابات» = teacher app open now.
-- The teacher app calls teacher_ping() every minute while it is on screen; admin_overview returns t.last_seen.
alter table public.teachers add column if not exists last_seen timestamptz;
create or replace function public.teacher_ping() returns void language sql security definer set search_path = '' as $$
  update public.teachers set last_seen = now() where id = auth.uid();
$$;
revoke all on function public.teacher_ping() from public, anon;
grant execute on function public.teacher_ping() to authenticated;
do $d$ declare f text; begin
  f := pg_get_functiondef('public.admin_overview'::regproc);
  if position('t.last_seen' in f) = 0 then
    f := replace(f, 'u.last_sign_in_at,', 'u.last_sign_in_at, t.last_seen,');
    execute f;
  end if;
end $d$;
