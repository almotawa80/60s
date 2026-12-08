-- 2026-12-03 (Khalid «الشخصية تطلع كل مرة؟»): the passport / host-welcome memory lives on the student, not only on the device,
-- so a new login, new phone or cleared browser never shows «شيخ النواخذة يقول» again.
alter table public.students add column if not exists ps jsonb;

create or replace function public.student_ps_get(p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.student_from_token(p_token); r jsonb;
begin select ps into r from public.students where id = v; return r; end $$;

create or replace function public.student_ps_set(p_token uuid, p_ps jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.student_from_token(p_token);
begin
  if p_ps is null or jsonb_typeof(p_ps) <> 'object' or length(p_ps::text) > 4000 then raise exception 'bad_ps'; end if;
  update public.students set ps = p_ps where id = v;
end $$;

revoke all on function public.student_ps_get(uuid), public.student_ps_set(uuid, jsonb) from public;
grant execute on function public.student_ps_get(uuid), public.student_ps_set(uuid, jsonb) to anon, authenticated;
