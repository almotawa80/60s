-- Khalid 2026-12-01: curriculum rounds in the arena mix grades by tier (example grade 7):
--   tier 1 (3 q): 2 from own grade + 1 from the grade before (medium/hard)
--   tier 2 (4 q): 4 from own grade
--   tier 3 (6 q): 5 from own grade + 1 from the grade after (easy)
-- Missing extra → filled from own grade; not enough at all → old behaviour (grade range).
do $do$
declare d text;
begin
  d := pg_get_functiondef('private.arena_pick(text,text[],uuid[],integer,integer,integer)'::regprocedure);
  d := replace(d, 'FUNCTION private.arena_pick(', 'FUNCTION private.arena_pick_old(');
  execute d;
end $do$;

create or replace function private.arena_pick_g(p_subject text, p_levels text[], p_recent uuid[], p_nq integer, p_grade integer)
 returns setof uuid language plpgsql set search_path = '' as $function$
declare v_own uuid[]; v_x uuid[]; v_nown int; v_xg int; v_xl text[]; v_all uuid[]; p int;
begin
  if p_nq <= 3 then v_nown := p_nq - 1; v_xg := p_grade - 1; v_xl := array['medium','hard'];
  elsif p_nq >= 6 then v_nown := p_nq - 1; v_xg := p_grade + 1; v_xl := array['easy'];
  else v_nown := p_nq; v_xg := null; end if;
  if v_xg is not null then
    select array_agg(id) into v_x from (select a.id from private.arena_q a where a.subj = p_subject and not a.game and a.grade = v_xg
       and a.level = any (v_xl) and not (a.id = any (p_recent)) order by random() limit 1) z;
  end if;
  if v_x is null then v_nown := p_nq; v_x := '{}'; end if;
  select array_agg(id) into v_own from (select a.id from private.arena_q a where a.subj = p_subject and not a.game and a.grade = p_grade
     and a.level = any (p_levels) and not (a.id = any (p_recent)) order by random() limit v_nown) z;
  if coalesce(array_length(v_own, 1), 0) < v_nown then return; end if;
  v_all := v_own;
  if array_length(v_x, 1) = 1 then p := 1 + floor(random() * p_nq)::int; v_all := v_all[1:p-1] || v_x || v_all[p:]; end if;
  return query select unnest(v_all);
end $function$;

create or replace function private.arena_pick(p_subject text, p_levels text[], p_recent uuid[], p_nq integer, p_secs integer, p_grade integer)
 returns setof uuid language plpgsql set search_path = '' as $function$
declare n int := 0; x uuid;
begin
  if p_grade is not null and p_subject not in ('*', 'isl:mix', 'عامة') and p_subject !~ '^[a-z]+:[a-z]+$' then
    for x in select * from private.arena_pick_g(p_subject, p_levels, p_recent, p_nq, p_grade) loop n := n + 1; return next x; end loop;
    if n > 0 then return; end if;
  end if;
  return query select * from private.arena_pick_old(p_subject, p_levels, p_recent, p_nq, p_secs, p_grade);
end $function$;
