-- Khalid 2026-12-09 «موافق وتطبق للجميع»: live grid: 15 s without a pick → a random free cell is picked for the player (question shows, 20 s to answer, then wrong);
-- two idle turns in a row (no tap at all) → that player quits (loses). Any answer tap resets the idle count.
CREATE OR REPLACE FUNCTION private.kw_lstep(p_host uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.kw_runs; s jsonb; t int; o int; v_now numeric := extract(epoch from clock_timestamp()); v_left numeric; v_el numeric; v_mi int; v_c int; v_ac int; v_i int; v_perm int[];
begin
  select * into a from public.kw_runs where id = p_host for update;
  s := a.bot;
  if a.finished_at is null and not private.kw_lover(s) then
    t := (s->>'turn')::int; o := 3 - t;
    v_el := greatest(0, v_now - (s->>'ts')::numeric);
    v_left := (s->'c'->>(t - 1))::numeric - v_el;
    v_c := coalesce((s->>'p')::int, -1);
    if v_left <= 0 then
      s := jsonb_set(s, array['c', (t - 1)::text], '0'::jsonb);
      s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', v_c, 'out', true)));
      s := jsonb_set(s - 'k' - 'pm' - 'q' - 'pt', '{p}', '-1'::jsonb);
      if s->>'kind' = 'grid' and (s->'c'->>(o - 1))::numeric > 0 then s := s || jsonb_build_object('turn', o, 'ts', v_now + 1.5); end if;
      update public.kw_runs set bot = s where id = a.id;
    elsif s->>'kind' = 'grid' and v_c < 0 and v_el >= 15.5 then
      v_mi := coalesce((s->'mi'->>(t - 1))::int, 0) + 1;
      if not s ? 'mi' then s := s || jsonb_build_object('mi', jsonb_build_array(0, 0)); end if;
      s := jsonb_set(s, array['mi', (t - 1)::text], to_jsonb(v_mi));
      if v_mi >= 2 then
        s := jsonb_set(s, array['c', (t - 1)::text], to_jsonb(round(greatest(0, v_left), 1)));
        s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', -1, 'idle', v_mi)));
        s := s || jsonb_build_object('quit', t);
      else
        select i into v_ac from generate_series(0, 8) i where (s->'b'->>i)::int = 0 order by random() limit 1;
        if v_ac is null then
          s := s || jsonb_build_object('quit', t);
        else
          v_i := v_ac * 3 + ((s->'u'->>v_ac)::int % 3);
          select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
          s := s || jsonb_build_object('p', v_ac, 'k', array_position(v_perm, a.keys[v_i + 1]) - 1, 'pm', to_jsonb(v_perm), 'pt', v_now);
          s := jsonb_set(s, array['u', v_ac::text], to_jsonb((s->'u'->>v_ac)::int + 1));
          s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', -1, 'idle', v_mi, 'auto', v_ac)));
        end if;
      end if;
      update public.kw_runs set bot = s where id = a.id;
    elsif s->>'kind' = 'grid' and v_c >= 0 and s ? 'pt' and v_now - (s->>'pt')::numeric >= 22 then
      s := jsonb_set(s, array['c', (t - 1)::text], to_jsonb(round(greatest(0, v_left), 1)));
      s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', v_c, 'ok', false, 't', round(v_el, 1), 'slow', true)));
      s := jsonb_set(s - 'k' - 'pm' - 'pt', '{p}', '-1'::jsonb);
      if (s->'c'->>(o - 1))::numeric > 0 then s := s || jsonb_build_object('turn', o, 'ts', v_now + 1.5); else s := s || jsonb_build_object('ts', v_now + 1.5); end if;
      update public.kw_runs set bot = s where id = a.id;
    end if;
  end if;
  if a.finished_at is null and private.kw_lover(s) then perform private.kw_lsettle(a.id, s); end if;
  return s;
end $function$;

CREATE OR REPLACE FUNCTION public.kw_lans(p_token uuid, p_run uuid, p_a integer, p_el numeric DEFAULT NULL::numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_sid uuid; h uuid; st int; s jsonb; a public.kw_runs; v_now numeric := extract(epoch from clock_timestamp()); v_el numeric; v_left numeric; v_ok boolean := false; v_key int := -1; v_cell int := -1; v_ot int;
begin
  v_sid := private.student_from_token(p_token);
  select host, seat into h, st from private.kw_lseat(p_run, v_sid);
  s := private.kw_lstep(h);
  select * into a from public.kw_runs where id = h;
  if a.finished_at is not null or (s->>'turn')::int <> st then return jsonb_build_object('late', true, 'st', private.kw_lview(h, s, st, null, v_sid)); end if;
  v_ot := 3 - st;
  v_el := greatest(0, v_now - (s->>'ts')::numeric);
  if p_el is not null then v_el := least(v_el, greatest(p_el, v_el - 3)); end if;
  v_left := (s->'c'->>(st - 1))::numeric - v_el;
  if s->>'kind' = 'grid' then
    v_cell := coalesce((s->>'p')::int, -1);
    if v_cell >= 0 then v_key := (s->>'k')::int; end if;
    if p_a between 0 and 3 and s ? 'mi' then s := jsonb_set(s, array['mi', (st - 1)::text], '0'::jsonb); end if;
    if v_left <= 0.3 or p_a = -1 then v_left := 0;
    elsif v_cell >= 0 and p_a between 0 and 3 then
      v_ok := p_a = v_key;
      if v_ok then s := jsonb_set(s, array['b', v_cell::text], to_jsonb(st)); end if;
    end if;
    s := jsonb_set(s - 'k' - 'pm' - 'pt', '{p}', '-1'::jsonb);
    s := jsonb_set(s, array['c', (st - 1)::text], to_jsonb(round(greatest(0, v_left), 1)));
    s := jsonb_set(s, '{ts}', to_jsonb(v_now + 1.5));
    if (s->'c'->>(v_ot - 1))::numeric > 0 then s := jsonb_set(s, '{turn}', to_jsonb(v_ot)); end if;
  else
    v_key := (s->>'k')::int;
    if v_left <= 0.3 or p_a < 0 then v_left := 0;
    else v_ok := p_a = v_key; if not v_ok then v_left := v_left - 5; end if;
    end if;
    v_left := greatest(0, round(v_left, 1));
    s := jsonb_set(s - 'k' - 'q', array['c', (st - 1)::text], to_jsonb(v_left));
    if v_left > 0 then s := private.kw_lq(s || jsonb_build_object('turn', v_ot, 'ts', v_now + 1.5), a.qids); end if;
  end if;
  s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', st, 'c', v_cell, 'ok', v_ok, 't', round(v_el, 1), 'out', v_left <= 0)));
  update public.kw_runs set bot = s where id = h;
  update public.kw_runs set ans = coalesce(ans, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('c', v_cell, 'a', p_a, 'ok', v_ok, 'el', round(v_el, 1))) where id = p_run;
  if private.kw_lover(s) then perform private.kw_lsettle(h, s); end if;
  return jsonb_build_object('ok', v_ok, 'key', v_key, 'st', private.kw_lview(h, s, st, null, v_sid));
end $function$;
