-- 2026-11-30: each challenge keeps its own question list (snapshot of the teacher's questions when the first round starts).
create table if not exists public.competition_questions(
  competition_id uuid not null references public.competitions(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  primary key (competition_id, question_id));
alter table public.competition_questions enable row level security;

create or replace function private.comp_snap(p_comp uuid) returns boolean
language plpgsql security definer set search_path to 'public','private' as $f$
declare c public.competitions; cl public.classes; v_types text[]; n int;
begin
  select * into c from public.competitions where id = p_comp; if c.id is null then return false; end if;
  select count(*) into n from public.competition_questions s join public.questions q on q.id = s.question_id and q.status = 'approved' where s.competition_id = p_comp;
  if n >= 4 then return true; end if;
  select * into cl from public.classes where id = c.class_id;
  v_types := coalesce(nullif(c.qtypes, '{}'), nullif(cl.qtypes, '{}'), '{curriculum,general,quick,memory}');
  delete from public.competition_questions where competition_id = p_comp;
  insert into public.competition_questions(competition_id, question_id)
  select p_comp, q.id from public.questions q
  where q.status = 'approved'
    and (q.owner_id = cl.teacher_id or (q.owner_id is null and exists (select 1 from public.question_picks pk where pk.teacher_id = cl.teacher_id and pk.question_id = q.id)))
    and not exists (select 1 from public.question_hides h where h.teacher_id = cl.teacher_id and h.question_id = q.id)
    and q.qtype = any (v_types)
    and (q.qtype <> 'curriculum'
         or (c.curriculum_id is not null and q.curriculum_id = any (coalesce(c.curricula, array[c.curriculum_id])) and (coalesce(cardinality(c.lessons), 0) = 0 or q.lesson = any (c.lessons)))
         or (c.curriculum_id is null and (cl.subject is null or q.subject is null or q.subject = cl.subject)));
  select count(*) into n from public.competition_questions where competition_id = p_comp;
  if n < 4 then delete from public.competition_questions where competition_id = p_comp; return false; end if;
  return true;
end $f$;

create or replace function private.comp_snap_reset() returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if (new.lessons, new.curricula, new.curriculum_id, new.qtypes) is distinct from (old.lessons, old.curricula, old.curriculum_id, old.qtypes) then
    delete from public.competition_questions where competition_id = new.id;
  end if; return new;
end $f$;
drop trigger if exists comp_snap_reset on public.competitions;
create trigger comp_snap_reset after update on public.competitions for each row execute function private.comp_snap_reset();

-- teacher page: how many questions this challenge has (its own list, else live pool)
create or replace function public.comp_pool(p_comp uuid) returns int
language plpgsql security definer set search_path to 'public','private' as $f$
declare c public.competitions; n int;
begin
  select co.* into c from public.competitions co join public.classes cl on cl.id = co.class_id where co.id = p_comp and cl.teacher_id = sup.uid();
  if c.id is null then return 0; end if;
  perform private.comp_snap(p_comp);
  select count(*) into n from public.competition_questions s join public.questions q on q.id = s.question_id and q.status = 'approved' where s.competition_id = p_comp;
  if n >= 4 then return n; end if;
  return public.question_pool(c.qtypes, c.curriculum_id, c.lessons);
end $f$;
grant execute on function public.comp_pool(uuid) to authenticated;

-- start_attempt draws from the challenge's own list when it has one
do $do$
declare d text; o text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'start_attempt';
  o := d;
  d := replace(d, 'v_n int := 4; v_secs int := 15;', 'v_n int := 4; v_secs int := 15; v_snap boolean := false;');
  d := replace(d, 'order by created_at desc limit 1;', 'order by created_at desc limit 1; if v_c.id is not null then v_snap := private.comp_snap(v_c.id); end if;');
  d := replace(d, '(q.owner_id = v_cl.teacher_id or (q.owner_id is null and exists (select 1 from public.question_picks pk where pk.teacher_id = v_cl.teacher_id and pk.question_id = q.id)))',
    '(case when v_snap then exists (select 1 from public.competition_questions cq where cq.competition_id = v_c.id and cq.question_id = q.id) else (q.owner_id = v_cl.teacher_id or (q.owner_id is null and exists (select 1 from public.question_picks pk where pk.teacher_id = v_cl.teacher_id and pk.question_id = q.id))) end)');
  d := replace(d, 'not exists (select 1 from public.question_hides h where h.teacher_id = v_cl.teacher_id and h.question_id = q.id)',
    '(v_snap or not exists (select 1 from public.question_hides h where h.teacher_id = v_cl.teacher_id and h.question_id = q.id))');
  if d = o or position('v_snap' in d) = 0 then raise exception 'start_attempt patch did not apply'; end if;
  execute d;
end $do$;

-- freeze the challenges that are running now
do $do$ declare r record; begin
  for r in select id from public.competitions where status = 'active' loop perform private.comp_snap(r.id); end loop;
end $do$;
