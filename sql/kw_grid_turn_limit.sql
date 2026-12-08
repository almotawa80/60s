-- Khalid 2026-12-08 card «١٥ ثانية للدور + خسارة بعد مرتين» (live فيلكا grid only):
-- a player has 15 s to pick a cell (0.5 s network grace); no pick → his turn passes (time used comes off his minute).
-- Two missed turns in a row → he loses (quit = his seat). A pick resets his count.
-- After picking, 22 s to answer (client sends -2 at 20 s) → counts as a wrong answer, turn passes.
-- State: s.mi = [misses seat1, seat2], s.pt = epoch of the pick.
create or replace function private.kw_lstep(p_host uuid) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare a public.kw_runs; s jsonb; t int; o int; v_now numeric := extract(epoch from clock_timestamp()); v_left numeric; v_el numeric; v_mi int; v_c int;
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
      s := jsonb_set(s, array['c', (t - 1)::text], to_jsonb(round(greatest(0, v_left), 1)));
      s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', -1, 'idle', v_mi)));
      if v_mi >= 2 then s := s || jsonb_build_object('quit', t);
      elsif (s->'c'->>(o - 1))::numeric > 0 then s := s || jsonb_build_object('turn', o, 'ts', v_now + 1.5);
      else s := s || jsonb_build_object('ts', v_now + 1.5); end if;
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
end $$;

create or replace function public.kw_lpick(p_token uuid, p_run uuid, p_cell integer) returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; h uuid; st int; s jsonb; a public.kw_runs; v_i int; qq record; v_perm int[];
begin
  v_sid := private.student_from_token(p_token);
  select host, seat into h, st from private.kw_lseat(p_run, v_sid);
  s := private.kw_lstep(h);
  select * into a from public.kw_runs where id = h;
  if a.finished_at is not null or s->>'kind' <> 'grid' or (s->>'turn')::int <> st then return jsonb_build_object('late', true, 'st', private.kw_lview(h, s, st, null, v_sid)); end if;
  if (s->>'p')::int = p_cell and s ? 'pm' then
    v_i := p_cell * 3 + (((s->'u'->>p_cell)::int - 1) % 3);
    select array_agg(x::int order by o) into v_perm from jsonb_array_elements_text(s->'pm') with ordinality e(x, o);
  else
    if p_cell not between 0 and 8 or (s->'b'->>p_cell)::int <> 0 then raise exception 'bad_move'; end if;
    if (s->>'p')::int >= 0 then raise exception 'picked'; end if;
    v_i := p_cell * 3 + ((s->'u'->>p_cell)::int % 3);
    select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
    s := s || jsonb_build_object('p', p_cell, 'k', array_position(v_perm, a.keys[v_i + 1]) - 1, 'pm', to_jsonb(v_perm), 'pt', extract(epoch from clock_timestamp()));
    s := jsonb_set(s, array['u', p_cell::text], to_jsonb((s->'u'->>p_cell)::int + 1));
    if s ? 'mi' then s := jsonb_set(s, array['mi', (st - 1)::text], '0'::jsonb); end if;
    update public.kw_runs set bot = s where id = h;
  end if;
  select body, options into qq from public.questions where id = a.qids[v_i + 1];
  return jsonb_build_object('b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k)),
    'left', round(greatest(0, (s->'c'->>(st - 1))::numeric - greatest(0, extract(epoch from clock_timestamp()) - (s->>'ts')::numeric)), 1));
end $$;
