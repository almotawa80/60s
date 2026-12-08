-- 2026-12-03 (Khalid «ناخذ المقترحات» #1): hand a class to another teacher with a one-time code (valid 3 days).
-- Students, results, challenges and the class code stay; only the owner changes. The new teacher's own question picks are used for new rounds.
alter table public.classes add column if not exists handover_code text, add column if not exists handover_at timestamptz;
create unique index if not exists classes_handover_code on public.classes(handover_code) where handover_code is not null;

create or replace function public.class_handover_create(p_class uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v text; n int := 0;
begin
  if not exists (select 1 from public.classes where id = p_class and teacher_id = sup.uid_w()) then raise exception 'not_allowed'; end if;
  loop
    v := upper(substr(translate(encode(extensions.gen_random_bytes(6), 'base64'), '+/=OIl01', ''), 1, 6)); n := n + 1;
    exit when length(v) = 6 and not exists (select 1 from public.classes where handover_code = v);
    if n > 20 then raise exception 'try_again'; end if;
  end loop;
  update public.classes set handover_code = v, handover_at = now() where id = p_class;
  return v;
end $$;

create or replace function public.class_handover_cancel(p_class uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin update public.classes set handover_code = null, handover_at = null where id = p_class and teacher_id = sup.uid_w(); end $$;

create or replace function public.class_handover_take(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.classes; me uuid := sup.uid_w();
begin
  if private.rl_blocked('code', 20, 400) then raise exception 'too_many'; end if;
  select * into c from public.classes where handover_code = upper(trim(p_code)) and handover_at > now() - interval '3 days' for update;
  if c.id is null then perform private.rl_hit('code'); raise exception 'invalid_handover'; end if;
  if c.teacher_id = me then raise exception 'own_class'; end if;
  update public.classes set teacher_id = me, handover_code = null, handover_at = null, archived = false, deleted_at = null where id = c.id;
  return jsonb_build_object('id', c.id, 'name', c.name);
end $$;

revoke all on function public.class_handover_create(uuid), public.class_handover_cancel(uuid), public.class_handover_take(text) from public;
grant execute on function public.class_handover_create(uuid), public.class_handover_cancel(uuid), public.class_handover_take(text) to authenticated;
