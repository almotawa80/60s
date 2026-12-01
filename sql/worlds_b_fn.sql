-- Worlds plan, batch 1 (Khalid approved the expert plan 2026-12-01): server part
-- 1) '*' (old Kuwait button) resolves to the player's current Kuwait island 'isl:<key>'; 'isl:mix' = «خلطة الديرة» (all Kuwait islands)
-- 2) difficulty: Kuwait islands follow the Kuwait level (kpts); other world islands follow the player's points on that island
--    (<100 = 3 easy × 20s, <200 = 4 easy/medium × 15s, else 6 medium/hard × 10s); curricula keep the overall level
-- 3) kpts counts Kuwait island rounds ('isl:%') as well as the old '*' rounds

create or replace function private.arena_kpts(p_sid uuid) returns int language sql stable set search_path = '' as $$
  select coalesce(sum(r.pts), 0)::int from public.arena_rounds r
   where r.student_id = p_sid and r.status = 'done' and (r.subject = '*' or r.subject like 'isl:%')
$$;

create or replace function private.arena_kw_key(p_n int) returns text language sql immutable set search_path = '' as $$
  select case when p_n <= 3 then 'qaruh' when p_n <= 6 then 'awha' when p_n <= 10 then 'maradim' when p_n <= 17 then 'kubbar'
              when p_n <= 24 then 'umnaml' when p_n <= 30 then 'miskan' when p_n <= 40 then 'warba' when p_n <= 50 then 'failaka' else 'bubiyan' end
$$;

create or replace function private.arena_rsubj(p_sid uuid, p_subj text) returns text language sql stable set search_path = '' as $$
  select case when p_subj = '*' then 'isl:' || private.arena_kw_key((private.arena_lvl(private.arena_kpts(p_sid))->>'n')::int) else p_subj end
$$;

create or replace function private.arena_tier2(p_sid uuid, p_subj text, p_lvl int) returns jsonb language plpgsql stable set search_path = '' as $$
declare v_p int;
begin
  if p_subj like 'isl:%' then
    return private.arena_tier((private.arena_lvl(private.arena_kpts(p_sid))->>'n')::int);
  end if;
  if p_subj ~ '^[a-z]+:[a-z]+$' then
    select coalesce(sum(r.pts), 0) into v_p from public.arena_rounds r where r.student_id = p_sid and r.status = 'done' and r.subject = p_subj;
    return private.arena_tier(case when v_p < 100 then 1 when v_p < 200 then 11 else 31 end);
  end if;
  return private.arena_tier(p_lvl);
end $$;

-- mix over one world's islands ('isl' → every Kuwait island); null keeps the old curricula mix
create or replace function private.arena_pick_mix(p_levels text[], p_recent uuid[], p_nq integer, p_secs integer, p_grade integer, p_w text)
 returns setof uuid language plpgsql set search_path = '' as $function$
declare v_subs text[]; v_ids uuid[] := '{}'; v_one uuid; s text; v_game uuid; i int := 0;
begin
  if p_w is null then return query select * from private.arena_pick_mix(p_levels, p_recent, p_nq, p_secs, p_grade); return; end if;
  select array_agg(subj order by random()) into v_subs from (
    select a.subj from private.arena_q a
     where a.subj like p_w || ':%' and not a.game and a.level = any (p_levels) and private.arena_gok(a.grade, p_grade)
     group by a.subj having count(*) >= 3) e;
  if v_subs is null then return; end if;
  while coalesce(array_length(v_ids, 1), 0) < p_nq and i < p_nq * 6 loop
    s := v_subs[1 + (i % array_length(v_subs, 1))]; i := i + 1; v_one := null;
    select x into v_one from private.arena_pick(s, p_levels, p_recent || v_ids, 1, 0, p_grade) x limit 1;
    if v_one is not null and not (v_one = any (v_ids)) then v_ids := v_ids || v_one; end if;
  end loop;
  if coalesce(array_length(v_ids, 1), 0) < p_nq then return; end if;
  if p_secs >= 15 and random() < 0.7 then
    select id into v_game from private.arena_q where subj = any (v_subs) and game and level = any (p_levels) and not (id = any (p_recent)) order by random() limit 1;
    if v_game is not null then v_ids[1 + floor(random() * p_nq)::int] := v_game; end if;
  end if;
  return query select unnest(v_ids);
end $function$;

do $do$
declare d text; n text;
begin
  -- arena_pick: 'isl:mix' mixes the Kuwait islands
  d := pg_get_functiondef('private.arena_pick(text,text[],uuid[],integer,integer,integer)'::regprocedure);
  n := replace(d, $q$if p_subject = '*' then return query select * from private.arena_pick_mix(p_levels, p_recent, p_nq, p_secs, p_grade); return; end if;$q$,
    $q$if p_subject = 'isl:mix' then return query select * from private.arena_pick_mix(p_levels, p_recent, p_nq, p_secs, p_grade, 'isl'); return; end if;
  if p_subject = '*' then return query select * from private.arena_pick_mix(p_levels, p_recent, p_nq, p_secs, p_grade); return; end if;$q$);
  if n = d then raise exception 'arena_pick patch failed'; end if; execute n;

  -- arena_start
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure);
  n := replace(d, 'v_t := private.arena_tier(v_lvl);', 'v_subj := private.arena_rsubj(v_sid, v_ps); v_t := private.arena_tier2(v_sid, v_subj, v_lvl);');
  if n = d then raise exception 'arena_start patch 1 failed'; end if; d := n;
  n := replace(d, 'v_subj := v_ps; if v_subj is null', 'if v_subj is null');
  if n = d then raise exception 'arena_start patch 2 failed'; end if; execute n;

  -- arena_seek
  d := pg_get_functiondef('public.arena_seek(uuid,text)'::regprocedure);
  n := replace(d, $q$v_lvl := (private.arena_lvl(v_pts)->>'n')::int; v_t := private.arena_tier(v_lvl);$q$,
    $q$v_lvl := (private.arena_lvl(v_pts)->>'n')::int; v_subj := private.arena_rsubj(v_sid, p_subject); v_t := private.arena_tier2(v_sid, v_subj, v_lvl);$q$);
  if n = d then raise exception 'arena_seek patch 1 failed'; end if; d := n;
  n := replace(d, $q$x; v_subj := p_subject;$q$, 'x;');
  if n = d then raise exception 'arena_seek patch 2 failed'; end if; d := n;
  n := replace(d, 'q.subject = p_subject and q.nq', 'q.subject = v_subj and q.nq');
  if n = d then raise exception 'arena_seek patch 3 failed'; end if; d := n;
  n := replace(d, 'values (v_sid, p_subject, v_nq, v_lvl)', 'values (v_sid, v_subj, v_nq, v_lvl)');
  if n = d then raise exception 'arena_seek patch 4 failed'; end if; execute n;

  -- arena_home: Kuwait points include the island rounds
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  n := replace(d, $q$'kpts', coalesce((select sum(r.pts) from public.arena_rounds r where r.student_id = v_sid and r.status = 'done' and r.subject = '*'), 0)$q$,
    $q$'kpts', private.arena_kpts(v_sid)$q$);
  if n = d then raise exception 'arena_home patch failed'; end if; execute n;
end $do$;
