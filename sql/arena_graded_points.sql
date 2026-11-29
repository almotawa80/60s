-- v652 (Khalid approved plan 2026-11-29): play without limit; rounds 1-10 a day = full points, 11-20 = half, after 20 = no points.
do $mig$
declare d text; n text;
begin
  d := pg_get_functiondef('private.arena_finish(uuid,integer)'::regprocedure);
  n := regexp_replace(d,
    'if \(select count\(\*\) from public\.arena_rounds x where x\.student_id = v_r\.student_id and x\.status = ''done'' and x\.pts > 0 and (.*?)\) >= 10 then v_tot := 0; end if;',
    'v_old := (select count(*) from public.arena_rounds x where x.student_id = v_r.student_id and x.status = ''done'' and not coalesce((x.opp->>''prac'')::boolean, false) and \1); if v_old >= 20 then v_tot := 0; elsif v_old >= 10 then v_tot := v_tot / 2; end if;');
  if n = d then raise exception 'arena_finish cap patch failed'; end if;
  execute n;
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  n := replace(d, '''today'', (select count(*) from public.arena_rounds where student_id = v_sid and status = ''done'' and created_at >= v_day),',
    '''today'', (select count(*) from public.arena_rounds where student_id = v_sid and status = ''done'' and created_at >= v_day and not coalesce((opp->>''prac'')::boolean, false)),');
  if n = d then raise exception 'arena_home patch failed'; end if;
  execute n;
end $mig$;
