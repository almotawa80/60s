-- تقريري الجديد: يحسب كل لعب اللاعب (الصف + المناهج + جزر الكويت). إضافة فقط، ما يغير شي موجود.
create or replace function private.stu_report2(v uuid) returns jsonb
language sql stable security definer set search_path to 'public','private' as $fn$
with dd as (
  select (now() at time zone 'Asia/Kuwait')::date d0
), wk as (
  select d0, d0 - extract(dow from d0)::int w0 from dd
), ar as (
  select r.id, r.subject, r.qids, r.ans, r.result, r.status, r.created_at at_, (r.created_at at time zone 'Asia/Kuwait')::date d
  from public.arena_rounds r where r.student_id = v
), aa as (
  select ar.d, ar.at_, ar.qids[e.ord] qid, coalesce((e.x->>'ok')::boolean, false) ok,
         least(greatest(coalesce((e.x->>'t')::numeric, 0), 0), 60) t,
         case when ar.subject ~ '^[a-z]+:' or ar.subject in ('*', 'عامة') then null else ar.subject end subj, null::text les, e.ord::int ord
  from ar, jsonb_array_elements(case when jsonb_typeof(ar.ans) = 'array' then ar.ans else '[]'::jsonb end) with ordinality e(x, ord)
), ca as (
  select a.play_date d, coalesce(aq.answered_at, a.started_at) at_, aq.question_id qid, coalesce(aq.is_correct, false) ok,
         least(greatest(coalesce(extract(epoch from (aq.answered_at - aq.served_at)), 0), 0), 60)::numeric t,
         nullif(aq.subject, '') subj, nullif(aq.lesson, '') les, aq.position ord
  from public.attempts a join public.attempt_questions aq on aq.attempt_id = a.id
  where a.student_id = v and a.status = 'finished' and aq.served_at is not null
), al as (
  select * from aa union all select * from ca
), kw as (
  select (k.started_at at time zone 'Asia/Kuwait')::date d, k.result,
         least(greatest(extract(epoch from (k.finished_at - k.started_at)), 0), 180)::numeric t
  from public.kw_runs k where k.student_id = v and k.finished_at is not null
), days as (
  select d, sum(t) secs from (select d, t from al union all select d, t from kw) x group by d
), lq as (
  select al.*, coalesce(al.les, nullif(q.lesson, '')) les2, coalesce(al.subj, c.subject) subj2, q.body, q.options, q.correct_index, q.payload, q.image
  from al left join public.questions q on q.id = al.qid left join public.curricula c on c.id = q.curriculum_id
), les as (
  select subj2 s, les2 l, count(*) t, count(*) filter (where ok) c from lq
  where subj2 is not null and les2 is not null and coalesce(payload->>'w', '') = '' group by 1, 2 having count(*) >= 4
), wr as (
  select distinct on (qid) qid, at_, body, subj2, les2,
         case when payload->>'kind' = 'order' then (select string_agg(x, ' ← ') from jsonb_array_elements_text(options) x) else options->>correct_index end rt
  from lq where not ok and body is not null and image is null and jsonb_typeof(options) = 'array'
    and coalesce(payload->>'kind', '') in ('', 'order') and at_ > now() - interval '30 days'
  order by qid, at_ desc
)
select jsonb_build_object(
  'games', (select count(*) from ar where status = 'done') + (select count(*) from kw) + (select count(*) from public.attempts a where a.student_id = v and a.status = 'finished'),
  'vs', (select count(*) from ar where status = 'done' and result is not null) + (select count(*) from kw where result in ('win', 'lose', 'draw')),
  'wins', (select count(*) from ar where status = 'done' and result = 'win') + (select count(*) from kw where result = 'win'),
  'total', (select count(*) from al), 'correct', (select count(*) filter (where ok) from al),
  'today', (select d0 from wk), 'w0', (select w0 from wk),
  'days', coalesce((select jsonb_agg(d order by d) from days, wk where d >= w0), '[]'),
  'mins', (select coalesce(round(sum(secs) / 60.0), 0) from days, wk where d >= w0),
  'mins0', (select coalesce(round(sum(secs) / 60.0), 0) from days, wk where d >= w0 - 7 and d < w0),
  'wt', (select count(*) from al, wk where d >= w0), 'wc', (select count(*) filter (where ok) from al, wk where d >= w0),
  'pt', (select count(*) from al, wk where d >= w0 - 7 and d < w0), 'pc', (select count(*) filter (where ok) from al, wk where d >= w0 - 7 and d < w0),
  'lessons', coalesce((select jsonb_agg(jsonb_build_object('s', s, 'l', l, 't', t, 'c', c) order by t desc) from (select * from les order by t desc limit 40) x), '[]'),
  'wrong', coalesce((select jsonb_agg(jsonb_build_object('q', body, 'right', rt, 's', subj2, 'l', les2) order by at_ desc) from (select * from wr where rt is not null order by at_ desc limit 8) x), '[]')
) $fn$;

create or replace function public.student_report2(p_token uuid) returns jsonb
language plpgsql security definer set search_path to 'public','private' as $fn$
declare v uuid := private.student_from_token(p_token);
begin
  return private.stu_report2(v);
end $fn$;
revoke all on function private.stu_report2(uuid) from public, anon, authenticated;
grant execute on function public.student_report2(uuid) to anon, authenticated;
