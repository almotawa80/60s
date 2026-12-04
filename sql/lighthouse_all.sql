-- «فنار الصف»: open for every class (all_on). To close again: update private.lh_cfg set all_on = false where id = 1;
alter table private.lh_cfg add column if not exists all_on boolean not null default false;

create or replace function private.lh_gap(p_class uuid, p_comp uuid)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare v_cfg private.lh_cfg; v_c public.competitions; v_r jsonb;
begin
  select * into v_cfg from private.lh_cfg where id = 1;
  if not coalesce(v_cfg.all_on, false) and (v_cfg.class_id is null or v_cfg.class_id <> p_class) then return null; end if;
  select * into v_c from public.competitions where id = p_comp and class_id = p_class;
  if v_c.id is null or (v_c.curriculum_id is null and coalesce(cardinality(v_c.curricula), 0) = 0) then return null; end if;
  if current_date < v_c.start_date + (v_cfg.from_day - 1) then return null; end if;
  with ans as (            -- real submitted answers only: no timeouts, no late answers, no unanswered rows
    select a.student_id, q.curriculum_id cur, q.lesson, aq.question_id, coalesce(aq.is_correct, false) ok
      from public.attempts a
      join public.students s on s.id = a.student_id and s.class_id = p_class and s.deleted_at is null
      join public.attempt_questions aq on aq.attempt_id = a.id
      join public.questions q on q.id = aq.question_id
     where a.competition_id = p_comp and a.kind = 'official'
       and aq.answered_at is not null and aq.chosen_index is not null
       and aq.answered_at <= aq.served_at + make_interval(secs => coalesce(a.secs, 20) + 2)
       and q.lesson is not null and q.curriculum_id is not null),
  per_st as (              -- each student once per lesson: «غلط» = more than half of their answers wrong
    select cur, lesson, student_id, (count(*) filter (where not ok)) * 2 > count(*) wrong
      from ans group by 1, 2, 3),
  per_l as (
    select cur, lesson, count(*) n, count(*) filter (where wrong) w from per_st group by 1, 2),
  ok_l as (
    select l.*, (select count(*) from private.lh_pool(l.cur, l.lesson)) nq from per_l l
     where l.n >= v_cfg.min_n and l.w * 100 >= v_cfg.min_pct * l.n and l.w > 0)
  select jsonb_build_object('cur', o.cur, 'lesson', o.lesson, 'n', o.n, 'w', o.w,
           'subject', coalesce((select c.title from public.curricula c where c.id = o.cur), ''))
    into v_r from ok_l o where o.nq >= 3
   order by o.w::numeric / o.n desc, o.w desc, o.lesson limit 1;
  return v_r;
end $$;

create or replace function public.lh_student_drill(p_token uuid)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare v_sid uuid; v_cls uuid; v_d public.lh_drills;
begin
  v_sid := private.student_from_token(p_token);
  select class_id into v_cls from public.students where id = v_sid and deleted_at is null;
  if v_cls is null or not exists (select 1 from private.lh_cfg c where c.id = 1 and (coalesce(c.all_on, false) or c.class_id = v_cls)) then return null; end if;
  select * into v_d from public.lh_drills where class_id = v_cls and created_at > now() - interval '7 days'
   order by created_at desc limit 1;
  if v_d.id is null then return null; end if;
  return jsonb_build_object('id', v_d.id, 'lesson', v_d.lesson, 'secs', 60,
    'qs', (select jsonb_agg(jsonb_build_object('id', q.id, 'body', q.body, 'options', q.options, 'correct', q.correct_index,
                                               'fact', q.payload->>'fact', 'image', q.image) order by array_position(v_d.question_ids, q.id))
             from public.questions q where q.id = any(v_d.question_ids) and q.status = 'approved'));
end $$;

update private.lh_cfg set all_on = true where id = 1;
