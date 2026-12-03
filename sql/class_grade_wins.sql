-- 2026-12-03 (Khalid: no-code player picked grade 6/7, then joined a grade 9 class with the teacher's code)
-- 1) A class student's grade always comes from his class, never from what he picked while playing without a code.
create or replace function private.arena_grade(p_sid uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select case when s.class_id is not null then coalesce(c.grade, private.grade_of_name(c.name), s.grade) else s.grade end
  from public.students s left join public.classes c on c.id = s.class_id where s.id = p_sid
$$;
-- 2) Carrying progress into the class account no longer copies the old picked grade.
do $do$ declare d text; o text; begin
  select pg_get_functiondef('private.solo_merge'::regproc) into d; o := d;
  d := replace(d, 'grade    = coalesce(t.grade, s.grade),', 'grade    = t.grade,');
  if d = o then raise exception 'solo_merge patch did not apply'; end if;
  execute d;
end $do$;
