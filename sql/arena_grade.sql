-- v676 (Khalid «افضل» 2026-11-29): arena questions follow the student's grade: curriculum questions from the
-- student's grade and the lower grades of the same stage (g7 → g6+g7); general questions for everyone.
-- Solo players pick the grade at signup (students.grade); class students get it from the class name; unknown → no filter.

alter table public.students add column if not exists grade smallint check (grade between 1 and 12);

create or replace function private.grade_of_name(p text) returns int language sql immutable set search_path to '' as $$
  select case
    when p like '%ثاني عشر%' then 12 when p like '%حادي عشر%' then 11 when p like '%عاشر%' then 10
    when p like '%تاسع%' then 9 when p like '%ثامن%' then 8 when p like '%سابع%' then 7 when p like '%سادس%' then 6
    when p like '%خامس%' then 5 when p like '%رابع%' then 4 when p like '%ثالث%' then 3 when p like '%ثاني%' then 2 when p like '%أول%' or p like '%اول%' then 1
    when translate(p, '١٢٣٤٥٦٧٨٩٠', '1234567890') ~ '(^|[^0-9])(1[0-2]|[1-9])([^0-9]|$)'
      then (regexp_match(translate(p, '١٢٣٤٥٦٧٨٩٠', '1234567890'), '(?:^|[^0-9])(1[0-2]|[1-9])(?:[^0-9]|$)'))[1]::int
    else null end
$$;

create or replace function private.arena_grade(p_sid uuid) returns int language sql stable security definer set search_path to '' as $$
  select coalesce(s.grade, private.grade_of_name(c.name)) from public.students s left join public.classes c on c.id = s.class_id where s.id = p_sid
$$;

-- question grade q (null = general) is OK for a student of grade g: same stage, not above
create or replace function private.arena_gok(q int, g int) returns boolean language sql immutable set search_path to '' as $$
  select q is null or g is null or (q <= g and q >= case when g <= 5 then 1 when g <= 9 then 6 else 10 end)
$$;

create or replace view private.arena_q as
 SELECT q.id,
        CASE WHEN (q.qtype = ANY (ARRAY['general'::text, 'quick'::text, 'memory'::text])) THEN 'عامة'::text ELSE c.subject END AS subj,
    q.level,
    (COALESCE((q.payload ->> 'kind'::text), ''::text) = 'game'::text) AS game,
    CASE WHEN (q.qtype = ANY (ARRAY['general'::text, 'quick'::text, 'memory'::text])) THEN NULL::int ELSE c.grade::int END AS grade
   FROM (public.questions q LEFT JOIN public.curricula c ON ((c.id = q.curriculum_id)))
  WHERE ((q.owner_id IS NULL) AND (q.status = 'approved'::text) AND (q.image IS NULL) AND (jsonb_typeof(q.options) = 'array'::text) AND (COALESCE((q.payload ->> 'noarena'::text), ''::text) <> 'true'::text) AND (((jsonb_array_length(q.options) = 4) AND (COALESCE((q.payload ->> 'kind'::text), ''::text) = ''::text) AND ((q.qtype = ANY (ARRAY['general'::text, 'quick'::text])) OR ((c.id IS NOT NULL) AND (c.owner_id IS NULL)))) OR ((q.qtype = 'memory'::text) AND ((q.payload ->> 'kind'::text) = 'game'::text) AND (q.source = 'game'::text))));

-- pick / spin with a grade
create or replace function private.arena_pick(p_subject text, p_levels text[], p_recent uuid[], p_nq integer, p_secs integer, p_grade int)
returns setof uuid language plpgsql set search_path to '' as $$
declare v_ids uuid[]; v_game uuid;
begin
  select array_agg(id) into v_ids from (
    select id from private.arena_q where subj = p_subject and not game and level = any (p_levels) and not (id = any (p_recent)) and private.arena_gok(grade, p_grade) order by random() limit p_nq) z;
  if coalesce(array_length(v_ids, 1), 0) < p_nq then return; end if;
  if p_secs >= 15 and random() < 0.7 then
    select id into v_game from private.arena_q where subj = p_subject and game and level = any (p_levels) and not (id = any (p_recent)) order by random() limit 1;
    if v_game is null then select id into v_game from private.arena_q where subj = p_subject and game and level = any (p_levels) order by random() limit 1; end if;
    if v_game is not null then v_ids[1 + floor(random() * p_nq)::int] := v_game; end if;
  end if;
  return query select unnest(v_ids);
end $$;

create or replace function private.arena_spin(p_levels text[], p_grade int) returns text language sql volatile set search_path to '' as $$
  select s from (
    select a.subj s from private.arena_q a
     where a.subj = any (private.arena_open()) and not a.game and a.level = any (p_levels) and private.arena_gok(a.grade, p_grade)
     group by a.subj having count(*) >= 12) e
  order by random() limit 1
$$;

-- patch callers by text replace
do $$ declare d text; begin
  -- arena_start
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure);
  d := replace(d, 'v_ps text := regexp_replace(p_subject, ''^prac:'', '''');', 'v_ps text := regexp_replace(p_subject, ''^prac:'', ''''); v_gr int;');
  d := replace(d, 'v_lvl := (private.arena_lvl(v_pts)->>''n'')::int;', 'v_lvl := (private.arena_lvl(v_pts)->>''n'')::int; v_gr := private.arena_grade(v_sid);');
  d := replace(d, 'private.arena_spin(v_levels)', 'private.arena_spin(v_levels, v_gr)');
  d := replace(d, 'v_recent, v_nq, v_secs)', 'v_recent, v_nq, v_secs, v_gr)');
  d := replace(d, '''{}''::uuid[], v_nq, v_secs)', '''{}''::uuid[], v_nq, v_secs, v_gr)');
  d := replace(d, '(select count(*) from private.arena_q a where a.id = any (r.qids)) = v_nq', '(select count(*) from private.arena_q a where a.id = any (r.qids) and private.arena_gok(a.grade, v_gr)) = v_nq');
  if d not like '%arena_gok(a.grade, v_gr)%' or d not like '%arena_spin(v_levels, v_gr)%' then raise exception 'arena_start patch failed'; end if;
  execute d;
  -- arena_seek (live pair: the lower of the two grades)
  d := pg_get_functiondef('public.arena_seek(uuid,text)'::regprocedure);
  d := replace(d, 'v_recent uuid[]; v_subj text;', 'v_recent uuid[]; v_subj text; v_gr int;');
  d := replace(d, 'private.arena_spin(v_levels)', 'private.arena_spin(v_levels, private.arena_grade(v_sid))');
  d := replace(d, 'student_id in (v_sid, v_q.student_id) order by created_at desc limit 16) z) y;', 'student_id in (v_sid, v_q.student_id) order by created_at desc limit 16) z) y; v_gr := least(private.arena_grade(v_sid), private.arena_grade(v_q.student_id));');
  d := replace(d, 'v_recent, v_nq, v_secs)', 'v_recent, v_nq, v_secs, v_gr)');
  d := replace(d, '''{}''::uuid[], v_nq, v_secs)', '''{}''::uuid[], v_nq, v_secs, v_gr)');
  if d not like '%least(private.arena_grade%' or d not like '%v_nq, v_secs, v_gr)%' then raise exception 'arena_seek patch failed'; end if;
  execute d;
  -- arena_home subjects list
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  d := replace(d, 'where a.level in (select jsonb_array_elements_text(v_t->''levels''))', 'where a.level in (select jsonb_array_elements_text(v_t->''levels'')) and private.arena_gok(a.grade, private.arena_grade(v_sid))');
  d := replace(d, '''nick'', private.arena_nick(v_sid),', '''nick'', private.arena_nick(v_sid), ''grade'', private.arena_grade(v_sid),');
  if d not like '%arena_gok(a.grade%' then raise exception 'arena_home patch failed'; end if;
  execute d;
end $$;

-- solo signup with grade (6-9 for now; middle-school bank only)
drop function if exists public.solo_signup(text, text, text, text, text);
create or replace function public.solo_signup(p_gender text, p_avatar text, p_district text, p_nick text, p_device text, p_grade int default null) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_cc text := private.req_country(); v_k text := 'b'; v_nick text; v_s public.students; v_tok uuid;
begin
  if private.rl_blocked('solo', 10, 300) then return jsonb_build_object('_err', 'too_many'); end if;
  insert into private.solo_log(cc, ok, hdr) values (v_cc, v_cc is null or v_cc = 'KW',
    (select string_agg(k, ',') from json_object_keys(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json) k));
  if v_cc is not null and v_cc <> 'KW' then return jsonb_build_object('_err', 'not_kw'); end if;
  if coalesce(p_gender, '') not in ('m', 'f') then raise exception 'bad_gender'; end if;
  if p_avatar is not null and p_avatar !~ '^p([1-9]|1[0-2])$' then raise exception 'bad_avatar'; end if;
  if coalesce(p_district, '') not in ('العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير') then raise exception 'bad_district'; end if;
  if p_grade is not null and p_grade not between 6 and 9 then raise exception 'bad_grade'; end if;
  if p_gender = 'f' then v_k := 'g'; end if;
  if not (coalesce(p_nick, '') = any (private.arena_words(v_k))) then raise exception 'bad_nick'; end if;
  if p_device is not null and (select count(*) from public.students where class_id is null and device = left(p_device, 64) and created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('_err', 'device_limit'); end if;
  perform private.rl_hit('solo');
  v_nick := private.solo_num_nick(p_nick);
  insert into public.students (class_id, name, code, gender, avatar, district, device, grade)
    values (null, v_nick, private.new_code(), p_gender, p_avatar, p_district, left(p_device, 64), p_grade) returning * into v_s;
  insert into public.arena_players (student_id, nick, av) values (v_s.id, v_nick, v_k || '1');
  insert into public.student_sessions (student_id) values (v_s.id) returning token into v_tok;
  return jsonb_build_object('token', v_tok, 'code', v_s.code, 'nick', v_nick, 'student', jsonb_build_object('id', v_s.id, 'name', v_nick));
end $$;
grant execute on function public.solo_signup(text, text, text, text, text, int) to anon, authenticated;

-- solo player can change the grade from «أنا»
create or replace function public.solo_set_grade(p_token uuid, p_grade int) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_sid uuid;
begin
  v_sid := private.student_from_token(p_token);
  if p_grade not between 6 and 9 then raise exception 'bad_grade'; end if;
  update public.students set grade = p_grade where id = v_sid and class_id is null;
  return jsonb_build_object('grade', p_grade);
end $$;
grant execute on function public.solo_set_grade(uuid, int) to anon, authenticated;

-- solo_me returns grade
do $$ declare d text; begin
  d := pg_get_functiondef('public.solo_me(uuid)'::regprocedure);
  d := replace(d, '''district'', v.district,', '''district'', v.district, ''grade'', v.grade,');
  if d not like '%''grade'', v.grade%' then raise exception 'solo_me patch failed'; end if;
  execute d;
end $$;
