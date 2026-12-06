-- Khalid 2026-12-07 (card «نخلطها ونلغي العوالم»): the 3 Kuwait challenges also draw questions from the hidden worlds (sol, hist, cont, art, sport). APPLIED as migration kw_mix_worlds.
do $$ declare f text; d text; begin
  foreach f in array array['public.kw_speed_start(uuid,uuid)','public.kw_grid_start(uuid,uuid)','public.kw_split_start(uuid,uuid)'] loop
    d := pg_get_functiondef(f::regprocedure);
    if position('a.subj like ''isl:%''' in d) = 0 then raise exception 'pattern missing in %', f; end if;
    d := replace(d, 'a.subj like ''isl:%''', 'split_part(a.subj, '':'', 1) in (''isl'',''sol'',''hist'',''cont'',''art'',''sport'')');
    execute d;
  end loop; end $$;
