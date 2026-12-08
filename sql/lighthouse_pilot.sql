-- «فنار الصف» pilot: after a lesson/subject class challenge, show the teacher the lesson most of the
-- class got wrong, let them preview 3 bank questions and publish an unscored 60-second practice.
-- NOT APPLIED. Off by default: private.lh_cfg.class_id is null until an admin turns one class on.
-- Never writes attempts / attempt_questions / points / streaks / arena data.

create table if not exists private.lh_cfg (
  id int primary key default 1 check (id = 1),
  class_id uuid,                       -- the ONE pilot class; null = feature off everywhere
  min_n int not null default 4,        -- at least this many students answered the lesson
  min_pct int not null default 50,     -- and at least this % of them got it wrong
  from_day int not null default 2,     -- card shows from this day of the challenge
  all_on boolean not null default false -- true = every class
);
insert into private.lh_cfg (id) values (1) on conflict (id) do nothing;

create table if not exists public.lh_drills (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  competition_id uuid not null references public.competitions(id) on delete cascade,
  curriculum_id uuid,
  lesson text not null,
  question_ids uuid[] not null,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  unique (competition_id, lesson)      -- a retry can never publish the same lesson twice
);
alter table public.lh_drills enable row level security;  -- no policies: reached only through the functions below
revoke all on public.lh_drills from anon, authenticated;

-- questions that fit a 60-second drill: approved, 4-option multiple choice, same curriculum + lesson
create or replace function private.lh_pool(p_cur uuid, p_lesson text)
returns setof public.questions language sql stable security definer set search_path = public as $$
  select q.* from public.questions q
   where q.curriculum_id = p_cur and q.lesson = p_lesson and q.status = 'approved'
     and q.qtype <> 'memory' and coalesce(q.payload->>'kind', '') = ''
     and jsonb_typeof(q.options) = 'array' and jsonb_array_length(q.options) = 4
     and q.correct_index between 0 and 3
$$;

-- the weakest lesson of a class in a challenge, aggregate numbers only, or null
create or replace function private.lh_grp(p_class uuid, p_comp uuid)
returns table(comp_id uuid, class_id uuid, class_name text) language sql stable security definer set search_path = public as $$
  with me as (select k.id, coalesce(k.group_id, k.id) g, c.teacher_id t from public.competitions k join public.classes c on c.id = k.class_id
               where k.id = p_comp and k.class_id = p_class)
  select k.id, k.class_id, c.name from me join public.competitions k on coalesce(k.group_id, k.id) = me.g
    join public.classes c on c.id = k.class_id and c.teacher_id = me.t and c.deleted_at is null
$$;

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

-- the 3 drill questions: the ones this class missed most in the challenge first, then the rest (stable order)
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

create or replace function private.lh_owner(p_class uuid, p_write boolean)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.classes where id = p_class and deleted_at is null
                   and teacher_id = case when p_write then sup.uid_w() else sup.uid() end) then raise exception 'forbidden'; end if;
end $$;

-- teacher results card: null (nothing to show) or aggregate counts + publish state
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

-- preview: exactly the 3 questions that publishing will send
create or replace function public.lh_teacher_preview(p_class uuid, p_comp uuid)
returns jsonb language plpgsql stable security definer set search_path = public, private as $$
declare v_g jsonb; v_ids uuid[];
begin
  perform private.lh_owner(p_class, false);
  v_g := private.lh_gap(p_class, p_comp);
  if v_g is null then raise exception 'no_gap'; end if;
  v_ids := private.lh_pick(p_class, p_comp, (v_g->>'cur')::uuid, v_g->>'lesson');
  return jsonb_build_object('lesson', v_g->>'lesson', 'subject', v_g->>'subject',
    'qs', (select jsonb_agg(jsonb_build_object('id', q.id, 'body', q.body, 'options', q.options, 'correct', q.correct_index,
                                               'fact', q.payload->>'fact', 'image', q.image) order by array_position(v_ids, q.id))
             from public.questions q where q.id = any(v_ids)));
end $$;

-- publish after the teacher confirms; a retry returns the existing drill instead of a second one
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

-- student home: the newest drill (last 7 days) for the student's own class, or null. Reads only.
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

-- admin: turn the pilot on for one class (or off with null) and tune the threshold
create or replace function public.lh_admin_set(p_class uuid, p_min_n int default 4, p_min_pct int default 50)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  if not exists (select 1 from private.admins where user_id = auth.uid()) then raise exception 'forbidden'; end if;
  update private.lh_cfg set class_id = p_class, min_n = greatest(2, p_min_n), min_pct = least(100, greatest(1, p_min_pct)) where id = 1;
end $$;

revoke all on function private.lh_grp(uuid, uuid), private.lh_pool(uuid, text), private.lh_gap(uuid, uuid), private.lh_pick(uuid, uuid, uuid, text), private.lh_owner(uuid, boolean) from public, anon, authenticated;
revoke all on function public.lh_teacher_card(uuid, uuid), public.lh_teacher_preview(uuid, uuid), public.lh_publish(uuid, uuid, text), public.lh_admin_set(uuid, int, int) from public, anon;
grant execute on function public.lh_teacher_card(uuid, uuid), public.lh_teacher_preview(uuid, uuid), public.lh_publish(uuid, uuid, text), public.lh_admin_set(uuid, int, int) to authenticated;
revoke all on function public.lh_student_drill(uuid) from public;
grant execute on function public.lh_student_drill(uuid) to anon, authenticated;
