-- v722 (Khalid 2026-11-29 «الأسئلة تتكرر في التحدي العام»):
-- 1) a question does not come back to the same player for 30 days (was: last 12 rounds), then 7 days, then anything
-- 2) inside one round no two questions start with the same two words (e.g. two «أكمل الآية» in a row), when the pool allows
-- 3) game questions (memory etc.) are only used when the player has not seen them in 30 days (no fallback repeat)

create or replace function private.arena_pick(p_subject text, p_levels text[], p_recent uuid[], p_nq integer, p_secs integer, p_grade integer)
 returns setof uuid
 language plpgsql
 set search_path to ''
as $function$
declare v_ids uuid[] := '{}'; v_keys text[] := '{}'; v_all uuid[] := '{}'; v_game uuid; r record;
begin
  for r in
    select a.id, split_part(regexp_replace(btrim(coalesce(q.body, '')), '\s+', ' ', 'g'), ' ', 1) || ' ' ||
                 split_part(regexp_replace(btrim(coalesce(q.body, '')), '\s+', ' ', 'g'), ' ', 2) k
      from private.arena_q a join public.questions q on q.id = a.id
     where a.subj = p_subject and not a.game and a.level = any (p_levels) and not (a.id = any (p_recent))
       and private.arena_gok(a.grade, p_grade)
     order by random() limit 300
  loop
    v_all := v_all || r.id;
    if array_length(v_ids, 1) is null or array_length(v_ids, 1) < p_nq then
      if not (r.k = any (v_keys)) then v_ids := v_ids || r.id; v_keys := v_keys || r.k; end if;
    end if;
  end loop;
  if coalesce(array_length(v_all, 1), 0) < p_nq then return; end if;
  -- not enough different openings: fill with the rest of the random list
  if coalesce(array_length(v_ids, 1), 0) < p_nq then
    select v_ids || array_agg(x) into v_ids from (select x from unnest(v_all) x where not (x = any (v_ids)) limit p_nq - coalesce(array_length(v_ids, 1), 0)) z;
  end if;
  if p_secs >= 15 and random() < 0.7 then
    select id into v_game from private.arena_q where subj = p_subject and game and level = any (p_levels) and not (id = any (p_recent)) order by random() limit 1;
    if v_game is not null then v_ids[1 + floor(random() * p_nq)::int] := v_game; end if;
  end if;
  return query select unnest(v_ids);
end $function$;

do $$
declare d text; o text;
begin
  -- arena_start
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure); o := d;
  d := replace(d, '(select qids from public.arena_rounds where student_id = v_sid order by created_at desc limit 12)',
                  '(select qids from public.arena_rounds where student_id = v_sid and created_at > now() - interval ''30 days'')');
  d := replace(d, 'select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, ''{}''::uuid[], v_nq, v_secs, v_gr) id) z;',
                  'select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, (select coalesce(array_agg(q7), ''{}'') from (select unnest(qids) q7 from public.arena_rounds where student_id = v_sid and created_at > now() - interval ''7 days'') y7), v_nq, v_secs, v_gr) id) z;
      if coalesce(array_length(v_qids, 1), 0) < v_nq then select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, ''{}''::uuid[], v_nq, v_secs, v_gr) id) z; end if;');
  if d = o or position('30 days' in d) = 0 or position('7 days' in d) = 0 then raise exception 'arena_start patch did not apply'; end if;
  execute d;
  -- arena_seek
  d := pg_get_functiondef('public.arena_seek(uuid,text)'::regprocedure); o := d;
  d := replace(d, '(select qids from public.arena_rounds where student_id in (v_sid, v_q.student_id) order by created_at desc limit 16)',
                  '(select qids from public.arena_rounds where student_id in (v_sid, v_q.student_id) and created_at > now() - interval ''30 days'')');
  d := replace(d, 'select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, ''{}''::uuid[], v_nq, v_secs, v_gr) id) z;',
                  'select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, (select coalesce(array_agg(q7), ''{}'') from (select unnest(qids) q7 from public.arena_rounds where student_id in (v_sid, v_q.student_id) and created_at > now() - interval ''7 days'') y7), v_nq, v_secs, v_gr) id) z;
      if coalesce(array_length(v_qids, 1), 0) < v_nq then select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, ''{}''::uuid[], v_nq, v_secs, v_gr) id) z; end if;');
  if d = o or position('30 days' in d) = 0 or position('7 days' in d) = 0 then raise exception 'arena_seek patch did not apply'; end if;
  execute d;
end $$;
