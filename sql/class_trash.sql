-- 2026-12-03 (Khalid «ابدا»): a student's progress belongs to the student, not to the class.
-- 1) «حذف» a class now sends it to the archive for 30 days (classes.deleted_at); the teacher can bring it back in one tap.
alter table public.classes add column if not exists deleted_at timestamptz;
-- 2) When a class is really deleted (after 30 days, or the teacher deletes the account), its students are NOT deleted:
--    they stay as players without a class, keeping islands, level, character, badges, and the class grade.
create or replace function private.class_detach_students() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.students s set class_id = null,
         grade = coalesce(s.grade, old.grade, private.grade_of_name(old.name))
   where s.class_id = old.id;
  return old;
end $$;
drop trigger if exists class_detach_students on public.classes;
create trigger class_detach_students before delete on public.classes for each row execute function private.class_detach_students();
-- 3) daily purge of classes deleted more than 30 days ago (students detach through the trigger above)
select cron.unschedule('mc-class-trash') where exists (select 1 from cron.job where jobname = 'mc-class-trash');
select cron.schedule('mc-class-trash', '30 0 * * *', $$delete from public.classes where deleted_at < now() - interval '30 days'$$);
