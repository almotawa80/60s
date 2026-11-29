-- v650 (Khalid 2026-11-29): no «جزيرة اليوم» and no ×2. The spin picks any open subject with equal chance.
create or replace function private.arena_spin(p_levels text[]) returns text language sql volatile security definer set search_path to '' as $$
  select s from (
    select a.subj s from private.arena_q a
     where a.subj = any (private.arena_open()) and not a.game and a.level = any (p_levels)
     group by a.subj having count(*) >= 12) e
  order by random()
  limit 1
$$;
do $mig$
declare d text;
begin
  d := pg_get_functiondef('private.arena_finish(uuid,integer)'::regprocedure);
  d := replace(d, ' * case when v_r.subject = private.arena_day() then 2 else 1 end', '');
  d := replace(d, '''x2'', v_r.subject = private.arena_day() and v_tot > 0, ', '');
  if position('arena_day' in d) > 0 then raise exception 'arena_finish patch failed'; end if;
  execute d;
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  d := replace(d, '''day'', private.arena_day(), ', '');
  if position('arena_day' in d) > 0 then raise exception 'arena_home patch failed'; end if;
  execute d;
end $mig$;
