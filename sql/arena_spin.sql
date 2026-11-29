-- v648 arena spin (Khalid 2026-11-29): one queue for every subject; the subject is chosen after the match
-- p_subject = '*' in arena_seek / arena_start means «any open subject»; «مادة اليوم» is weighted ×3 in the spin and pays ×2 points.
create or replace function private.arena_open() returns text[] language sql immutable set search_path to '' as $$
  select array['التربية الإسلامية','اللغة العربية','الرياضيات','عامة']::text[]
$$;
create or replace function private.arena_day() returns text language sql stable set search_path to '' as $$
  select o[1 + (((now() at time zone 'Asia/Kuwait')::date - date '2026-01-01') % array_length(o, 1))]
  from (select private.arena_open() o) z
$$;
create or replace function private.arena_spin(p_levels text[]) returns text language sql volatile security definer set search_path to '' as $$
  select s from (
    select a.subj s from private.arena_q a
     where a.subj = any (private.arena_open()) and not a.game and a.level = any (p_levels)
     group by a.subj having count(*) >= 12) e
  order by -ln(greatest(random(), 1e-9)) / case when s = private.arena_day() then 3 else 1 end
  limit 1
$$;
do $mig$
declare d text;
begin
  -- arena_seek
  d := pg_get_functiondef('public.arena_seek(uuid,text)'::regprocedure);
  d := replace(d, 'v_perms jsonb; v_recent uuid[];', 'v_perms jsonb; v_recent uuid[]; v_subj text;');
  d := replace(d, 'select array_agg(x) into v_levels from jsonb_array_elements_text(v_t->''levels'') x;',
                  'select array_agg(x) into v_levels from jsonb_array_elements_text(v_t->''levels'') x; v_subj := case when p_subject = ''*'' then private.arena_spin(v_levels) else p_subject end;');
  d := replace(d, 'private.arena_pick(p_subject,', 'private.arena_pick(v_subj,');
  d := replace(d, 'values (v_sid, p_subject, v_lvl,', 'values (v_sid, v_subj, v_lvl,');
  d := replace(d, 'values (v_q.student_id, p_subject,', 'values (v_q.student_id, v_subj,');
  if position('v_subj := case' in d) = 0 or position('arena_pick(p_subject' in d) > 0 or position('values (v_q.student_id, v_subj,' in d) = 0 then raise exception 'arena_seek patch failed'; end if;
  execute d;
  -- arena_start
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure);
  d := replace(d, 'v_p numeric; v_g text;', 'v_p numeric; v_g text; v_subj text;');
  d := replace(d, 'select array_agg(x) into v_levels from jsonb_array_elements_text(v_t->''levels'') x;',
                  'select array_agg(x) into v_levels from jsonb_array_elements_text(v_t->''levels'') x; v_subj := case when p_subject = ''*'' then private.arena_spin(v_levels) else p_subject end; if v_subj is null then raise exception ''no_questions''; end if;');
  d := replace(d, 'r.subject = p_subject', 'r.subject = v_subj');
  d := replace(d, 'private.arena_pick(p_subject,', 'private.arena_pick(v_subj,');
  d := replace(d, 'values (v_sid, p_subject, v_lvl,', 'values (v_sid, v_subj, v_lvl,');
  d := replace(d, '''subject'', p_subject', '''subject'', v_subj');
  if position('v_subj := case' in d) = 0 or position('p_subject,' in replace(d, 'arena_start(p_token uuid, p_subject text', '')) > 0 or position('r.subject = v_subj' in d) = 0 then raise exception 'arena_start patch failed'; end if;
  execute d;
  -- arena_finish: «مادة اليوم» pays double
  d := pg_get_functiondef('private.arena_finish(uuid,integer)'::regprocedure);
  d := replace(d, 'v_tot := v_me * 10 + v_speed + v_bonus;', 'v_tot := (v_me * 10 + v_speed + v_bonus) * case when v_r.subject = private.arena_day() then 2 else 1 end;');
  d := replace(d, '''pts'', v_tot,', '''pts'', v_tot, ''x2'', v_r.subject = private.arena_day(),');
  if position('arena_day()' in d) = 0 or position('''x2''' in d) = 0 then raise exception 'arena_finish patch failed'; end if;
  execute d;
  -- arena_home: tell the client today's subject
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  d := replace(d, '''pts'', coalesce(v_p.pts, 0), ''lvl''', '''day'', private.arena_day(), ''pts'', coalesce(v_p.pts, 0), ''lvl''');
  if position('arena_day()' in d) = 0 then raise exception 'arena_home patch failed'; end if;
  execute d;
end $mig$;
