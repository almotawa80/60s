-- v997 (Khalid 2026-12-02): when a challenge has a subject (curriculum) plus extra types
-- (general / quick / memory), the round takes ONE question from the extras at a random
-- position and the rest from the subject. Without a subject, the mix stays as before.
-- Safe to run more than once.
do $$
declare d text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'start_attempt';
  if position('v_xpos' in d) > 0 then raise notice 'already applied'; return; end if;
  d := replace(d, 'v_snap boolean := false;', 'v_snap boolean := false; v_st text[]; v_xt text[]; v_xpos int := 0;');
  d := replace(d, 'v_levels := v_levels[1:v_n]; foreach v_lv in array v_levels loop',
    'v_levels := v_levels[1:v_n];' || chr(10) ||
    '  v_xt := array(select t from unnest(v_types) t where t <> ''curriculum'');' || chr(10) ||
    '  if ''curriculum'' = any (v_types) and cardinality(v_xt) > 0 then v_xpos := 1 + floor(random() * v_n)::int; end if;' || chr(10) ||
    '  foreach v_lv in array v_levels loop');
  d := replace(d, 'if v_i <= coalesce(array_length(v_ids, 1), 0) then continue; end if;',
    'if v_i <= coalesce(array_length(v_ids, 1), 0) then continue; end if;' || chr(10) ||
    '    v_st := case when v_xpos = 0 then v_types when v_i = v_xpos then v_xt else array[''curriculum''] end;');
  -- first (preferred) pick of each slot uses the slot's types
  d := regexp_replace(d, 'and q\.qtype = any \(v_types\)(\s+and \(q\.qtype <> ''curriculum''\s+or \(v_c\.curriculum_id is not null)', 'and q.qtype = any (v_st)\1');
  -- second pick (any level) too, so a short subject level does not fall back to the extras
  d := regexp_replace(d, 'and q\.qtype = any \(v_types\)(\s+and \(q\.qtype <> ''curriculum'' or v_c\.curriculum_id is null or q\.curriculum_id = any \(coalesce\(v_c\.curricula, array\[v_c\.curriculum_id\]\)\) and \(coalesce)', 'and q.qtype = any (v_st)\1');
  if position('any (v_st)' in d) = 0 then raise exception 'patch did not match start_attempt'; end if;
  execute d;
end $$;
