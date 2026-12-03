-- v1104 (Khalid «تمام ننفذ» 2026-12-03): hidden per-subject level 1..60 for the curriculum island (المناهج).
-- 60 = 12 grades x 5 steps: grade = ceil(lv/5); step (lv-1)%5 = easy · easy+medium · medium · medium+hard · hard.
-- Class students start at the first level of their class grade and never go below it; no-code players start at 1.
-- Placement: while every answer is right, each correct answer jumps a whole grade (+5); after the first miss:
-- perfect round +2, at least half right +1, else stays. Never drops. Opponent = recorded round within ±2 levels.
-- The visible 1..60 level (points) is unchanged.

create table if not exists private.arena_skill (
  student_id uuid not null references public.students(id) on delete cascade,
  subj text not null,
  lv int not null default 1,
  n int not null default 0,
  placing boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (student_id, subj));
alter table private.arena_skill enable row level security;
alter table public.arena_rounds add column if not exists skill smallint;

create or replace function private.arena_floor(p_sid uuid) returns int
language sql stable security definer set search_path to '' as $$
  select greatest(1, case when s.class_id is not null then (coalesce(c.grade, private.grade_of_name(c.name)) - 1) * 5 + 1 end)
  from public.students s left join public.classes c on c.id = s.class_id where s.id = p_sid $$;

create or replace function private.arena_skill_get(p_sid uuid, p_subj text) returns int
language plpgsql security definer set search_path to '' as $$
declare v_f int := coalesce(private.arena_floor(p_sid), 1); v_lv int;
begin
  insert into private.arena_skill (student_id, subj, lv) values (p_sid, p_subj, v_f) on conflict do nothing;
  update private.arena_skill set lv = greatest(lv, v_f) where student_id = p_sid and subj = p_subj returning lv into v_lv;
  return least(60, v_lv);
end $$;

-- level → nearest grade that has questions in this subject + difficulty set
create or replace function private.arena_skill_q(p_subj text, p_lv int) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare v_g int := ceil(greatest(1, least(60, p_lv)) / 5.0)::int; v_s int := (greatest(1, least(60, p_lv)) - 1) % 5; v_a int;
begin
  select a.grade into v_a from private.arena_q a where a.subj = p_subj and not a.game and a.grade is not null
   group by a.grade order by abs(a.grade - v_g), a.grade desc limit 1;
  if v_a is null then return null; end if;
  if v_a > v_g then v_s := 0; elsif v_a < v_g then v_s := 4; end if;
  return jsonb_build_object('g', v_a, 'l', (array['["easy"]','["easy","medium"]','["medium"]','["medium","hard"]','["hard"]'])[v_s + 1]::jsonb);
end $$;

create or replace function private.arena_skill_after(p_sid uuid, p_subj text, p_me int, p_nq int) returns void
language plpgsql security definer set search_path to '' as $$
declare v_f int := coalesce(private.arena_floor(p_sid), 1);
begin
  update private.arena_skill set
    lv = least(60, greatest(v_f, lv + case when placing then 5 * p_me when p_me >= p_nq then 2 when p_me * 2 >= p_nq then 1 else 0 end)),
    placing = placing and p_me >= p_nq, n = n + 1, updated_at = now()
  where student_id = p_sid and subj = p_subj;
end $$;

revoke all on function private.arena_floor(uuid), private.arena_skill_get(uuid, text), private.arena_skill_q(text, int), private.arena_skill_after(uuid, text, int, int) from public, anon, authenticated;

-- patch arena_start and arena_finish by exact text replacement (each must match once)
do $$
declare d text; n text;
begin
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure); n := d;
  n := replace(n, 'v_gr int; v_ord int[]; v_wrong uuid;', 'v_gr int; v_ord int[]; v_wrong uuid; v_cur boolean; v_sk int; v_sq jsonb;');
  n := replace(n, 'if v_subj is null then raise exception ''no_questions''; end if;',
    'if v_subj is null then raise exception ''no_questions''; end if;
  v_cur := v_subj not in (''*'', ''isl:mix'', ''عامة'') and v_subj !~ ''^[a-z]+:[a-z]+$'';
  if v_cur then v_sk := private.arena_skill_get(v_sid, v_subj); v_sq := private.arena_skill_q(v_subj, v_sk);
    if v_sq is not null then v_gr := (v_sq->>''g'')::int; select array_agg(x) into v_levels from jsonb_array_elements_text(v_sq->''l'') x; else v_cur := false; v_sk := null; end if; end if;');
  n := replace(n, 'and r.nq = v_nq and r.student_id <> v_sid', 'and r.nq = v_nq and r.student_id <> v_sid and (not v_cur or r.skill between v_sk - 2 and v_sk + 2)');
  n := replace(n, 'insert into public.arena_rounds (student_id, subject, lvl, nq, secs, qids, perms, opp_round, opp, served_at)',
                  'insert into public.arena_rounds (student_id, subject, lvl, nq, secs, qids, perms, opp_round, opp, served_at, skill)');
  n := replace(n, 'v_opp, now() + interval ''6 seconds'')', 'v_opp, now() + interval ''6 seconds'', v_sk)');
  if n = d or position('v_sk int' in n) = 0 or position('r.skill between' in n) = 0 or position(', v_sk)' in n) = 0 or position('arena_skill_q' in n) = 0 then
    raise exception 'arena_start patch did not apply'; end if;
  execute n;

  d := pg_get_functiondef('private.arena_finish(uuid,integer)'::regprocedure); n := d;
  n := replace(n, 'from jsonb_array_elements(v_r.ans) e;', 'from jsonb_array_elements(v_r.ans) e;
  if v_r.skill is not null and not coalesce((v_r.opp->>''prac'')::boolean, false) then perform private.arena_skill_after(v_r.student_id, v_r.subject, v_me, v_r.nq); end if;');
  if position('arena_skill_after' in n) = 0 then raise exception 'arena_finish patch did not apply'; end if;
  execute n;
end $$;
