-- 2026-11-30: a student whose app froze right after joining (session created on the server, token never saved on the device)
-- can come back from the SAME device with the same name. Other devices stay refused (name_taken).
do $do$
declare d text; o text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'private' and p.proname = 'student_join_impl';
  o := d;
  d := replace(d, 'if exists (select 1 from public.student_sessions where student_id = v_s.id) then raise exception ''name_taken''; end if;',
                  'if exists (select 1 from public.student_sessions where student_id = v_s.id) and not (p_device is not null and v_s.device = left(p_device, 64)) then raise exception ''name_taken''; end if;');
  if d = o then raise exception 'student_join_impl patch did not apply'; end if;
  execute d;
end $do$;
