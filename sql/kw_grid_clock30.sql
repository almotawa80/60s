-- Khalid 2026-12-09 «كل لاعب ٣٠ ثانية واختيار المربع ١٠ ثواني… اذا ما جاوب تروح ال٣٠ ثانية ويفوز خصمه»
-- Grid (live + bot): each player's clock = 30 s for the whole game and runs ONLY while his question is on screen (from s.pt).
-- Picking a cell has its own 10 s (not taken from the clock); after 10 s a random free cell is picked for him.
-- A clock that reaches 0 loses at once. Line of 3 wins; full board → more cells; equal → draw.

CREATE OR REPLACE FUNCTION private.kw_grid_over(s jsonb)
 RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO ''
AS $function$
  select private.kw_grid_line(s->'b', 1) or private.kw_grid_line(s->'b', 2) or private.kw_grid_full(s->'b')
    or (s->'c'->>0)::numeric <= 0 or (s->'c'->>1)::numeric <= 0;
$function$;

-- result for seat 1: quit, line, clock, count
CREATE OR REPLACE FUNCTION private.kw_grid_res(s jsonb)
 RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path TO ''
AS $function$
declare m1 int; m2 int;
begin
  if coalesce((s->>'quit')::int, 0) > 0 then return case (s->>'quit')::int when 1 then 'lose' else 'win' end; end if;
  if private.kw_grid_line(s->'b', 1) then return 'win'; end if;
  if private.kw_grid_line(s->'b', 2) then return 'lose'; end if;
  if (s->'c'->>0)::numeric <= 0 then return 'lose'; end if;
  if (s->'c'->>1)::numeric <= 0 then return 'win'; end if;
  select count(*) filter (where e::int = 1), count(*) filter (where e::int = 2) into m1, m2 from jsonb_array_elements_text(s->'b') e;
  return case when m1 > m2 then 'win' when m1 < m2 then 'lose' else 'draw' end;
end $function$;

CREATE OR REPLACE FUNCTION private.kw_lstep(p_host uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare a public.kw_runs; s jsonb; t int; o int; v_now numeric := extract(epoch from clock_timestamp()); v_left numeric; v_el numeric; v_c int; v_ac int; v_i int; v_perm int[];
begin
  select * into a from public.kw_runs where id = p_host for update;
  s := a.bot;
  if a.finished_at is null and not private.kw_lover(s) then
    t := (s->>'turn')::int; o := 3 - t;
    v_c := coalesce((s->>'p')::int, -1);
    if s->>'kind' = 'grid' then
      if v_c >= 0 then
        v_left := (s->'c'->>(t - 1))::numeric - greatest(0, v_now - coalesce((s->>'pt')::numeric, (s->>'ts')::numeric));
        if v_left <= 0 then
          s := jsonb_set(s, array['c', (t - 1)::text], '0'::jsonb);
          s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', v_c, 'out', true)));
          s := jsonb_set(s - 'k' - 'pm' - 'pt', '{p}', '-1'::jsonb);
          update public.kw_runs set bot = s where id = a.id;
        end if;
      elsif v_now - (s->>'ts')::numeric >= 10.5 then
        select i into v_ac from generate_series(0, 8) i where (s->'b'->>i)::int = 0 order by random() limit 1;
        if v_ac is not null then
          v_i := v_ac * 3 + ((s->'u'->>v_ac)::int % 3);
          select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
          s := s || jsonb_build_object('p', v_ac, 'k', array_position(v_perm, a.keys[v_i + 1]) - 1, 'pm', to_jsonb(v_perm), 'pt', v_now);
          s := jsonb_set(s, array['u', v_ac::text], to_jsonb((s->'u'->>v_ac)::int + 1));
          s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', -1, 'auto', v_ac)));
          update public.kw_runs set bot = s where id = a.id;
        end if;
      end if;
    else
      v_el := greatest(0, v_now - (s->>'ts')::numeric);
      v_left := (s->'c'->>(t - 1))::numeric - v_el;
      if v_left <= 0 then
        s := jsonb_set(s, array['c', (t - 1)::text], '0'::jsonb);
        s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', v_c, 'out', true)));
        s := jsonb_set(s - 'k' - 'pm' - 'q' - 'pt', '{p}', '-1'::jsonb);
        update public.kw_runs set bot = s where id = a.id;
      end if;
    end if;
  end if;
  if a.finished_at is null and private.kw_lover(s) then perform private.kw_lsettle(a.id, s); end if;
  return s;
end $function$;

CREATE OR REPLACE FUNCTION public.kw_lans(p_token uuid, p_run uuid, p_a integer, p_el numeric DEFAULT NULL::numeric)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_sid uuid; h uuid; st int; s jsonb; a public.kw_runs; v_now numeric := extract(epoch from clock_timestamp()); v_el numeric; v_left numeric; v_ok boolean := false; v_key int := -1; v_cell int := -1; v_ot int;
begin
  v_sid := private.student_from_token(p_token);
  select host, seat into h, st from private.kw_lseat(p_run, v_sid);
  s := private.kw_lstep(h);
  select * into a from public.kw_runs where id = h;
  if a.finished_at is not null or (s->>'turn')::int <> st then return jsonb_build_object('late', true, 'st', private.kw_lview(h, s, st, null, v_sid)); end if;
  v_ot := 3 - st;
  if s->>'kind' = 'grid' then
    v_cell := coalesce((s->>'p')::int, -1);
    if v_cell < 0 then return jsonb_build_object('late', true, 'st', private.kw_lview(h, s, st, null, v_sid)); end if;
    v_key := (s->>'k')::int;
    v_el := greatest(0, v_now - coalesce((s->>'pt')::numeric, (s->>'ts')::numeric));
    if p_el is not null then v_el := least(v_el, greatest(p_el, v_el - 3)); end if;
    v_left := (s->'c'->>(st - 1))::numeric - v_el;
    if v_left <= 0.3 or p_a = -1 then v_left := 0;
    elsif p_a between 0 and 3 then
      v_ok := p_a = v_key;
      if v_ok then s := jsonb_set(s, array['b', v_cell::text], to_jsonb(st)); end if;
    end if;
    s := jsonb_set(s - 'k' - 'pm' - 'pt' - 'mi', '{p}', '-1'::jsonb);
    s := jsonb_set(s, array['c', (st - 1)::text], to_jsonb(round(greatest(0, v_left), 1)));
    s := jsonb_set(s, '{ts}', to_jsonb(v_now + 1.5));
    s := jsonb_set(s, '{turn}', to_jsonb(v_ot));
  else
    v_el := greatest(0, v_now - (s->>'ts')::numeric);
    if p_el is not null then v_el := least(v_el, greatest(p_el, v_el - 3)); end if;
    v_left := (s->'c'->>(st - 1))::numeric - v_el;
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

CREATE OR REPLACE FUNCTION public.kw_lpick(p_token uuid, p_run uuid, p_cell integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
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
    if (s->>'p')::int >= 0 then return jsonb_build_object('late', true, 'st', private.kw_lview(h, s, st, null, v_sid)); end if;
    if p_cell not between 0 and 8 or (s->'b'->>p_cell)::int <> 0 then raise exception 'bad_move'; end if;
    v_i := p_cell * 3 + ((s->'u'->>p_cell)::int % 3);
    select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
    s := s || jsonb_build_object('p', p_cell, 'k', array_position(v_perm, a.keys[v_i + 1]) - 1, 'pm', to_jsonb(v_perm), 'pt', extract(epoch from clock_timestamp()));
    s := jsonb_set(s, array['u', p_cell::text], to_jsonb((s->'u'->>p_cell)::int + 1));
    update public.kw_runs set bot = s where id = h;
  end if;
  select body, options into qq from public.questions where id = a.qids[v_i + 1];
  return jsonb_build_object('b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k)),
    'left', round(greatest(0, (s->'c'->>(st - 1))::numeric - greatest(0, extract(epoch from clock_timestamp()) - (s->>'pt')::numeric)), 1));
end $function$;

CREATE OR REPLACE FUNCTION private.kw_lsettle(p_host uuid, s jsonb)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare a public.kw_runs; v_res text; v_inv text; m1 int; m2 int;
begin
  select * into a from public.kw_runs where id = p_host;
  if a.finished_at is not null then return; end if;
  if s->>'kind' = 'grid' then
    select count(*) filter (where e::int = 1), count(*) filter (where e::int = 2) into m1, m2 from jsonb_array_elements_text(s->'b') e;
    v_res := private.kw_grid_res(s);
  else
    if coalesce((s->>'quit')::int, 0) > 0 then v_res := case (s->>'quit')::int when 1 then 'lose' else 'win' end; end if;
    m1 := ceil((s->'c'->>0)::numeric)::int; m2 := ceil((s->'c'->>1)::numeric)::int;
    if v_res is null then v_res := case when (s->'c'->>0)::numeric <= 0 then 'lose' else 'win' end; end if;
  end if;
  v_inv := case v_res when 'win' then 'lose' when 'lose' then 'win' else 'draw' end;
  perform private.kw_pay(a.id, v_res, m1, m2);
  perform private.kw_pay(a.opp_run, v_inv, m2, m1);
end $function$;

CREATE OR REPLACE FUNCTION private.kw_lview(p_host uuid, s jsonb, p_seat integer, p_seen integer, p_sid uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v jsonb; r public.kw_runs; tk public.pearl_tickets; w public.pearl_wallets; v_now numeric := extract(epoch from clock_timestamp()); v_my boolean; v_i int; qq record; v_g boolean := s->>'kind' = 'grid'; v_c0 numeric; v_c1 numeric;
begin
  v_my := (s->>'turn')::int = p_seat;
  v := jsonb_build_object('kind', s->>'kind', 'turn', case when v_my then 1 else 2 end,
    'c', case when p_seat = 1 then s->'c' else jsonb_build_array(s->'c'->1, s->'c'->0) end,
    'el', case when not v_g then round(v_now - (s->>'ts')::numeric, 2) when coalesce((s->>'p')::int, -1) >= 0 and s ? 'pt' then round(greatest(0, v_now - (s->>'pt')::numeric), 2) else 0 end,
    'n', jsonb_array_length(coalesce(s->'log', '[]')),
    'log', coalesce((select jsonb_agg(case when p_seat = 1 then e else jsonb_set(e, '{s}', to_jsonb(3 - (e->>'s')::int)) end order by i)
      from jsonb_array_elements(coalesce(s->'log', '[]')) with ordinality x(e, i) where i > coalesce(p_seen, 0)), '[]'));
  if v_g then
    v := v || jsonb_build_object('p', coalesce((s->>'p')::int, -1), 'pe', round(v_now - (s->>'ts')::numeric, 2), 'pk', 10,
      'b', (select jsonb_agg(case when e::int = 0 then 0 when e::int = p_seat then 1 else 2 end order by i) from jsonb_array_elements_text(s->'b') with ordinality x(e, i)));
    if v_my and coalesce((s->>'p')::int, -1) >= 0 and s ? 'pm' then
      v_i := (s->>'p')::int * 3 + (((s->'u'->>(s->>'p')::int)::int - 1) % 3);
      select body, options into qq from public.questions where id = (select qids[v_i + 1] from public.kw_runs where id = p_host);
      v := v || jsonb_build_object('q', jsonb_build_object('b', qq.body, 'o', (select jsonb_agg(qq.options->(x::int) order by o) from jsonb_array_elements_text(s->'pm') with ordinality e(x, o))));
    end if;
  elsif v_my and s ? 'q' then v := v || jsonb_build_object('q', s->'q');
  end if;
  select * into r from public.kw_runs where student_id = p_sid and (id = p_host or (bot->>'host')::uuid = p_host);
  if r.finished_at is not null then
    select * into tk from public.pearl_tickets where id = r.ticket_id; w := private.pearl_wallet(p_sid);
    v_c0 := (v->'c'->>0)::numeric; v_c1 := (v->'c'->>1)::numeric;
    v := v || jsonb_build_object('end', jsonb_build_object('result', r.result, 'me', r.me, 'opp', r.opp, 'bal', w.bal,
      'got', case r.result when 'win' then tk.prize when 'draw' then tk.fee else 0 end, 'pts', case r.result when 'win' then 20 when 'draw' then 10 else 5 end,
      'line', case when not v_g then 0 when private.kw_grid_line(v->'b', 1) then 1 when private.kw_grid_line(v->'b', 2) then 2 else 0 end,
      'out', case when not v_g or private.kw_grid_line(v->'b', 1) or private.kw_grid_line(v->'b', 2) then 0 when v_c0 <= 0 then 1 when v_c1 <= 0 then 2 else 0 end,
      'quit', case when coalesce((s->>'quit')::int, 0) = 0 then 0 when (s->>'quit')::int = p_seat then 1 else 2 end));
  end if;
  return v;
end $function$;

-- bot grid
CREATE OR REPLACE FUNCTION private.kw_grid_bot(s jsonb, isl integer)
 RETURNS jsonb LANGUAGE plpgsql SET search_path TO ''
AS $function$
declare mv jsonb := '[]'; v_c int; v_t numeric; v_pk numeric; v_ok boolean; v_acc numeric; v_at numeric; b jsonb; k int; cand int[]; i int;
begin
  v_acc := (array[0.72, 0.64, 0.56])[isl % 3 + 1];
  v_at := (s->>'ts')::numeric;
  while (s->>'turn')::int = 2 and not private.kw_grid_over(s) loop
    b := s->'b';
    v_pk := round((1.0 + random() * 1.8)::numeric, 1);
    v_t := round((2.2 + random() * 3.8)::numeric, 1);
    v_c := null;
    for k in 1..2 loop
      exit when v_c is not null;
      for i in 0..8 loop
        if (b->>i)::int = 0 and private.kw_grid_line(jsonb_set(b, array[i::text], to_jsonb(case k when 1 then 2 else 1 end)), case k when 1 then 2 else 1 end) then v_c := i; exit; end if;
      end loop;
    end loop;
    if v_c is null and (b->>4)::int = 0 and random() < 0.7 then v_c := 4; end if;
    if v_c is null then
      select array_agg(x order by random()) into cand from unnest(array[0,2,6,8,1,3,5,7,4]) x where (b->>x)::int = 0;
      v_c := cand[1];
    end if;
    if v_t >= (s->'c'->>1)::numeric then
      v_t := (s->'c'->>1)::numeric; v_at := v_at + v_pk + v_t;
      s := jsonb_set(s, '{c,1}', '0'::jsonb);
      mv := mv || jsonb_build_array(jsonb_build_object('c', v_c, 'pk', v_pk, 't', v_t, 'out', true));
    else
      v_ok := random() < v_acc - case when v_c = 4 then 0.08 else 0 end;
      s := jsonb_set(s, '{c,1}', to_jsonb((s->'c'->>1)::numeric - v_t));
      if v_ok then s := jsonb_set(s, array['b', v_c::text], '2'::jsonb); end if;
      v_at := v_at + v_pk + v_t + 1.2;
      mv := mv || jsonb_build_array(jsonb_build_object('c', v_c, 'pk', v_pk, 't', v_t, 'ok', v_ok));
      s := jsonb_set(s, '{turn}', '1'::jsonb);
    end if;
  end loop;
  s := jsonb_set(s, '{ts}', to_jsonb(v_at));
  return jsonb_build_object('s', s, 'mv', mv);
end $function$;

CREATE OR REPLACE FUNCTION public.kw_grid_pick(p_token uuid, p_run uuid, p_cell integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_sid uuid; r public.kw_runs; s jsonb; v_i int; qq record; v_perm int[]; v_left numeric;
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and kind = 'grid' for update;
  if not found or r.finished_at is not null then raise exception 'bad_run'; end if;
  s := r.bot;
  if (s->>'turn')::int = 1 and (s->>'p')::int = p_cell and s ? 'pm' then
    v_i := p_cell * 3 + (((s->'u'->>p_cell)::int - 1) % 3);
    select body, options into qq from public.questions where id = r.qids[v_i + 1];
    select array_agg(x::int order by o) into v_perm from jsonb_array_elements_text(s->'pm') with ordinality e(x, o);
  else
    if (s->>'turn')::int <> 1 or p_cell not between 0 and 8 or (s->'b'->>p_cell)::int <> 0 then raise exception 'bad_move'; end if;
    if (s->>'p')::int >= 0 then raise exception 'picked'; end if;
    v_i := p_cell * 3 + ((s->'u'->>p_cell)::int % 3);
    select body, options, correct_index into qq from public.questions where id = r.qids[v_i + 1];
    select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
    s := jsonb_set(jsonb_set(jsonb_set(jsonb_set(s, '{p}', to_jsonb(p_cell)), array['u', p_cell::text], to_jsonb((s->'u'->>p_cell)::int + 1)), '{k}', to_jsonb(array_position(v_perm, qq.correct_index) - 1)), '{pm}', to_jsonb(v_perm));
    s := s || jsonb_build_object('pt', extract(epoch from clock_timestamp()));
    update public.kw_runs set bot = s where id = r.id;
  end if;
  v_left := (s->'c'->>0)::numeric - greatest(0, extract(epoch from clock_timestamp()) - coalesce((s->>'pt')::numeric, (s->>'ts')::numeric));
  return jsonb_build_object('b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k)), 'left', round(greatest(0, v_left), 1));
end $function$;

CREATE OR REPLACE FUNCTION public.kw_grid_answer(p_token uuid, p_run uuid, p_a integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_sid uuid; r public.kw_runs; s jsonb; v_el numeric; v_left numeric; v_ok boolean := false; v_key int := -1; v_cell int; bt jsonb; v_now numeric := extract(epoch from clock_timestamp()); v_end jsonb;
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and kind = 'grid' for update;
  if not found or r.finished_at is not null then raise exception 'bad_run'; end if;
  s := r.bot;
  if (s->>'turn')::int <> 1 then raise exception 'not_your_turn'; end if;
  v_cell := coalesce((s->>'p')::int, -1);
  v_el := case when v_cell >= 0 then greatest(0, v_now - coalesce((s->>'pt')::numeric, (s->>'ts')::numeric)) else 0 end;
  v_left := (s->'c'->>0)::numeric - v_el;
  if v_left <= 0.3 or p_a = -1 then v_left := 0;
  elsif v_cell >= 0 and p_a between 0 and 3 then
    v_key := (s->>'k')::int; v_ok := p_a = v_key;
    if v_ok then s := jsonb_set(s, array['b', v_cell::text], '1'::jsonb); end if;
  end if;
  if v_cell >= 0 and v_key < 0 then v_key := (s->>'k')::int; end if;
  s := jsonb_set(jsonb_set(jsonb_set(s, '{c,0}', to_jsonb(round(greatest(0, v_left), 1))), '{p}', '-1'::jsonb), '{ts}', to_jsonb(v_now + 1.2));
  s := s - 'k' - 'pt';
  if not private.kw_grid_over(s) then
    s := jsonb_set(s, '{turn}', '2'::jsonb);
    bt := private.kw_grid_bot(s, r.isl); s := bt->'s';
  end if;
  update public.kw_runs set bot = s, ans = coalesce(ans, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('c', v_cell, 'a', p_a, 'ok', v_ok, 'el', round(v_el, 1))) where id = r.id;
  if private.kw_grid_over(s) then v_end := private.kw_grid_settle(r.id); end if;
  return jsonb_build_object('ok', v_ok, 'key', v_key, 'b', s->'b', 'c', s->'c', 'turn', s->'turn', 'mv', coalesce(bt->'mv', '[]'::jsonb), 'end', v_end);
end $function$;

CREATE OR REPLACE FUNCTION private.kw_grid_settle(p_run uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare r public.kw_runs; s jsonb; tk public.pearl_tickets; w public.pearl_wallets; v_me int; v_op int; v_res text; v_got int := 0; v_pts int; v_rc int; v_ln int := 0; v_out int := 0;
begin
  select * into r from public.kw_runs where id = p_run for update; s := r.bot;
  select count(*) filter (where e::int = 1), count(*) filter (where e::int = 2) into v_me, v_op from jsonb_array_elements_text(s->'b') e;
  v_res := private.kw_grid_res(s);
  if private.kw_grid_line(s->'b', 1) then v_ln := 1; elsif private.kw_grid_line(s->'b', 2) then v_ln := 2;
  elsif (s->'c'->>0)::numeric <= 0 then v_out := 1; elsif (s->'c'->>1)::numeric <= 0 then v_out := 2; end if;
  update public.kw_runs set finished_at = now(), me = v_me, opp = v_op, result = v_res where id = r.id;
  select * into tk from public.pearl_tickets where id = r.ticket_id for update;
  v_got := case v_res when 'win' then tk.prize when 'draw' then tk.fee else 0 end;
  update public.pearl_tickets set status = case v_res when 'win' then 'won' when 'draw' then 'draw' else 'lost' end, settled_at = now() where id = tk.id and status = 'open';
  get diagnostics v_rc = row_count;
  w := private.pearl_wallet(r.student_id);
  if v_got > 0 and v_rc > 0 then
    update public.pearl_wallets set bal = bal + v_got where student_id = r.student_id returning * into w;
    insert into public.pearl_log(student_id, delta, bal, reason, ref) values (r.student_id, v_got, w.bal, case v_res when 'win' then 'prize' else 'refund' end, tk.id);
  end if;
  v_pts := case v_res when 'win' then 20 when 'draw' then 10 else 5 end;
  if v_rc > 0 then
    insert into public.arena_players(student_id, pts, wins, games) values (r.student_id, v_pts, (v_res = 'win')::int, 1)
      on conflict (student_id) do update set pts = public.arena_players.pts + v_pts, wins = public.arena_players.wins + (v_res = 'win')::int, games = public.arena_players.games + 1, updated_at = now();
  end if;
  return jsonb_build_object('result', v_res, 'me', v_me, 'opp', v_op, 'line', v_ln, 'out', v_out, 'got', v_got, 'bal', w.bal, 'pts', v_pts);
end $function$;

-- 30 s clocks at start (text patch of kw_seek / kw_grid_start)
DO $$
declare d text;
begin
  d := pg_get_functiondef('public.kw_seek(uuid,uuid)'::regprocedure);
  if position($q$'kind', 'grid', 'b', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'u', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'c', '[60,60]'::jsonb$q$ in d) = 0 then raise exception 'kw_seek pattern'; end if;
  execute replace(d, $q$'kind', 'grid', 'b', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'u', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'c', '[60,60]'::jsonb$q$, $q$'kind', 'grid', 'b', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'u', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'c', '[30,30]'::jsonb$q$);
  d := pg_get_functiondef('public.kw_grid_start(uuid,uuid)'::regprocedure);
  if position($q$'c', '[60,60]'::jsonb$q$ in d) = 0 then raise exception 'kw_grid_start pattern'; end if;
  execute replace(d, $q$'c', '[60,60]'::jsonb$q$, $q$'c', '[30,30]'::jsonb$q$);
end $$;

-- resume (bot grid): clock only counts while the question is open
DO $$
declare d text;
begin
  d := pg_get_functiondef('public.kw_resume(uuid)'::regprocedure);
  if position($q$if r.kind = 'grid' then
    if coalesce((s->>'p')::int, -1) >= 0 then q := public.kw_grid_pick(p_token, r.id, (s->>'p')::int); end if;$q$ in d) = 0 then raise exception 'kw_resume pattern'; end if;
  execute replace(d, $q$if r.kind = 'grid' then
    if coalesce((s->>'p')::int, -1) >= 0 then q := public.kw_grid_pick(p_token, r.id, (s->>'p')::int); end if;$q$, $q$if r.kind = 'grid' then
    v_left := (s->'c'->>0)::numeric;
    if coalesce((s->>'p')::int, -1) >= 0 then q := public.kw_grid_pick(p_token, r.id, (s->>'p')::int); v_left := greatest(0, round((s->'c'->>0)::numeric - greatest(0, v_now - coalesce((s->>'pt')::numeric, (s->>'ts')::numeric)), 1)); end if;$q$);
end $$;
