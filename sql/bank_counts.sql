-- additive: bank counts per curriculum/lesson/qtype for the teacher questions page (loads questions lazily)
create or replace function public.bank_counts()
returns table(cu uuid, lesson text, qt text, n int, p int)
language sql stable security definer set search_path to 'public'
as $$
  select q.curriculum_id, q.lesson, q.qtype::text, count(*)::int,
         count(*) filter (where pk.question_id is not null)::int
  from public.questions q
  left join public.question_picks pk on pk.question_id = q.id and pk.teacher_id = sup.uid()
  where q.owner_id is null and q.status = 'approved'
    and not exists (select 1 from public.question_hides h where h.question_id = q.id and h.teacher_id = sup.uid())
  group by 1, 2, 3
$$;
grant execute on function public.bank_counts() to authenticated;
