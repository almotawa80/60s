-- «فنار الصف»: shared challenges count as one + open for every class.
-- To close again: update private.lh_cfg set all_on = false where id = 1;
alter table private.lh_cfg add column if not exists all_on boolean not null default false;

-- the challenge's classes: a shared challenge (same group_id) counts as one, limited to the same teacher's live classes
create or replace function private.lh_grp(p_class uuid, p_comp uuid)
returns table(comp_id uuid, class_id uuid, class_name text) language sql stable security definer set search_path = public as $$
  with me as (select k.id, coalesce(k.group_id, k.id) g, c.teacher_id t from public.competitions k join public.classes c on c.id = k.class_id
               where k.id = p_comp and k.class_id = p_class)
  select k.id, k.class_id, c.name from me join public.competitions k on coalesce(k.group_id, k.id) = me.g
    join public.classes c on c.id = k.class_id and c.teacher_id = me.t and c.deleted_at is null
$$;

-- the weakest lesson of the challenge (all its classes together), aggregate numbers only, or null
create or replace function private.lh_gap(p_class uuid, p_comp uuid)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare v_cfg private.lh_cfg; v_c public.competitions; v_r jsonb;
begin
  select * into v_cfg from private.lh_cfg where id = 1;
  if not coalesce(v_cfg.all_on, false) and (v_cfg.class_id is null or not exists (select 1 from private.lh_grp(p_class, p_comp) g where g.class_id = v_cfg.class_id)) then return null; end if;
  select * into v_c from public.competitions where id = p_comp and class_id = p_class;
  if v_c.id is null or (v_c.curriculum_id is null and coalesce(cardinality(v_c.curricula), 0) = 0) then return null; end if;
  if current_date < v_c.start_date + (v_cfg.from_day - 1) then return null; end if;
  with grp as (select * from private.lh_grp(p_class, p_comp)),
  ans as (            -- real submitted answers only: no timeouts, no late answers, no unanswered rows
    select a.student_id, g.class_name, q.curriculum_id cur, q.lesson, coalesce(aq.is_correct, false) ok
      from grp g
      join public.attempts a on a.competition_id = g.comp_id and a.kind = 'official'
      join public.students s on s.id = a.student_id and s.class_id = g.class_id and s.deleted_at is null
      join public.attempt_questions aq on aq.attempt_id = a.id
      join public.questions q on q.id = aq.question_id
     where aq.answered_at is not null and aq.chosen_index is not null
       and aq.answered_at <= aq.served_at + make_interval(secs => coalesce(a.secs, 20) + 2)
       and q.lesson is not null and q.curriculum_id is not null),
  per_st as (         -- each student once per lesson: «غلط» = more than half of their answers wrong
    select cur, lesson, class_name, student_id, (count(*) filter (where not ok)) * 2 > count(*) wrong
      from ans group by 1, 2, 3, 4),
  per_l as (
    select cur, lesson, count(*) n, count(*) filter (where wrong) w from per_st group by 1, 2),
  ok_l as (
    select l.*, (select count(*) from private.lh_pool(l.cur, l.lesson)) nq from per_l l
     where l.n >= v_cfg.min_n and l.w * 100 >= v_cfg.min_pct * l.n and l.w > 0)
  select jsonb_build_object('cur', o.cur, 'lesson', o.lesson, 'n', o.n, 'w', o.w,
           'subject', coalesce((select c.title from public.curricula c where c.id = o.cur), ''),
           'classes', (select count(*) from grp),
           'by', (select coalesce(jsonb_agg(x.class_name order by x.r desc, x.class_name), '[]'::jsonb) from (
                    select p.class_name, avg(p.wrong::int) r from per_st p where p.cur = o.cur and p.lesson = o.lesson
                     group by 1 having count(*) >= 2 and avg(p.wrong::int) * 100 >= v_cfg.min_pct order by 2 desc, 1 limit 3) x))
    into v_r from ok_l o where o.nq >= 3
   order by o.w::numeric / o.n desc, o.w desc, o.lesson limit 1;
  if v_r is not null and (v_r->>'classes')::int < 2 then v_r := v_r - 'by'; end if;
  return v_r;
end $$;

-- the 3 drill questions: the ones the challenge's classes missed most first, then the rest (stable order)
create or replace function private.lh_pick(p_class uuid, p_comp uuid, p_cur uuid, p_lesson text)
returns uuid[] language sql stable security definer set search_path = public, private as $$
  select array_agg(id order by miss desc, id) from (
    select p.id, (select count(*) from private.lh_grp(p_class, p_comp) g
                    join public.attempts a on a.competition_id = g.comp_id and a.kind = 'official'
                    join public.students s on s.id = a.student_id and s.class_id = g.class_id
                    join public.attempt_questions aq on aq.attempt_id = a.id
                   where aq.question_id = p.id and aq.chosen_index is not null and aq.is_correct is false) miss
      from private.lh_pool(p_cur, p_lesson) p order by 2 desc, 1 limit 3) x
$$;

create or replace function public.lh_teacher_card(p_class uuid, p_comp uuid)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare v_g jsonb; v_d public.lh_drills;
begin
  perform private.lh_owner(p_class, false);
  v_g := private.lh_gap(p_class, p_comp);
  if v_g is null then return null; end if;
  select * into v_d from public.lh_drills where competition_id = p_comp and lesson = v_g->>'lesson';
  return jsonb_build_object('lesson', v_g->>'lesson', 'subject', v_g->>'subject', 'n', v_g->'n', 'w', v_g->'w',
                            'classes', v_g->'classes', 'by', v_g->'by', 'published', v_d.id is not null, 'at', v_d.created_at);
end $$;

-- publish to every class of the challenge at once; a retry never adds a second drill
create or replace function public.lh_publish(p_class uuid, p_comp uuid, p_lesson text)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare v_g jsonb; v_ids uuid[]; v_n int; v_had int;
begin
  perform private.lh_owner(p_class, true);
  v_g := private.lh_gap(p_class, p_comp);
  if v_g is null or v_g->>'lesson' is distinct from p_lesson then raise exception 'no_gap'; end if;
  v_ids := private.lh_pick(p_class, p_comp, (v_g->>'cur')::uuid, p_lesson);
  if coalesce(cardinality(v_ids), 0) < 3 then raise exception 'few_questions'; end if;
  select count(*) into v_had from public.lh_drills d join private.lh_grp(p_class, p_comp) g on g.comp_id = d.competition_id where d.lesson = p_lesson;
  insert into public.lh_drills (class_id, competition_id, curriculum_id, lesson, question_ids, created_by)
  select g.class_id, g.comp_id, (v_g->>'cur')::uuid, p_lesson, v_ids, sup.uid_w() from private.lh_grp(p_class, p_comp) g
  on conflict (competition_id, lesson) do nothing;
  get diagnostics v_n = row_count;
  return jsonb_build_object('dup', v_n = 0, 'classes', v_had + v_n);
end $$;

revoke all on function private.lh_grp(uuid, uuid) from public, anon, authenticated;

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
