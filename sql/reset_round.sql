-- v1100 (Khalid 2026-12-03): teacher «🔁 أعد جولة اليوم» on the challenge page student sheet.
-- Today's official round of the student (any active challenge of her class) becomes a finished practice round:
-- its points leave the standings and the one_official_per_day slot is free, so she plays today's round again.
create or replace function public.teacher_reset_round(p_student uuid)
returns jsonb language plpgsql security definer set search_path to 'public', 'private' as $$
declare v_n int := 0;
begin
  if not exists (select 1 from public.students s join public.classes c on c.id = s.class_id
                 where s.id = p_student and c.teacher_id = sup.uid_w()) then raise exception 'forbidden'; end if;
  with u as (
    update public.attempts a set kind = 'practice', status = 'finished', finished_at = coalesce(a.finished_at, now())
    from public.competitions k
    where a.student_id = p_student and a.kind = 'official' and a.competition_id = k.id
      and k.status = 'active' and a.play_date = private.comp_day(k.open_at)
    returning a.id)
  select count(*) into v_n from u;
  return jsonb_build_object('reset', v_n);
end $$;
revoke all on function public.teacher_reset_round(uuid) from public, anon;
grant execute on function public.teacher_reset_round(uuid) to authenticated;
