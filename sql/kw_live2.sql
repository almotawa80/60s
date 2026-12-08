-- Real opponent for ALL three Kuwait challenges + widening level band (Khalid 2026-12-07 «ودنا نطبقها… الخصم الحقيقي لجميع الجزر»).
-- Beta-only feature (pearls / Kuwait challenges are not on main yet). Additive table column; replaces kw_seek/kw_leave (beta only callers).
-- Band: first 5s only players within 5 levels, then within 15, after 10s anyone on the same price card. Client gives up after 15s → bot.
-- Live grid/split: two runs (A host seat 1, B seat 2). Shared state in A.bot (same shape as the bot game + live, kind, log[]);
-- B.bot = {host, seat:2}. Every move/answer goes through the host row (locked). A player's clock runs only on his turn;
-- when it runs out the other player's poll applies it. Split: clock out = lose. Grid: clock out = no more turns, the other continues.

alter table public.kw_queue add column if not exists lvl int;

-- host run and my seat for a run of mine
create or replace function private.kw_lseat(p_run uuid, p_sid uuid, out host uuid, out seat int) language plpgsql stable security definer set search_path to '' as $$
declare r public.kw_runs;
begin
  select * into r from public.kw_runs where id = p_run and student_id = p_sid and live and kind in ('grid', 'split');
  if not found then raise exception 'bad_run'; end if;
  if r.bot ? 'host' then host := (r.bot->>'host')::uuid; seat := 2; else host := r.id; seat := 1; end if;
end $$;

-- next split question into the state (n, k, q)
create or replace function private.kw_lq(s jsonb, p_qids uuid[]) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare qq record; v_perm int[]; v_n int := coalesce((s->>'n')::int, 0);
begin
  select body, options, correct_index into qq from public.questions where id = p_qids[(v_n % array_length(p_qids, 1)) + 1];
  select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
  return s || jsonb_build_object('n', v_n + 1, 'k', array_position(v_perm, qq.correct_index) - 1,
    'q', jsonb_build_object('n', v_n + 1, 'b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k))));
end $$;

create or replace function private.kw_lover(s jsonb) returns boolean language sql immutable set search_path to '' as $$
  select coalesce((s->>'quit')::int, 0) > 0 or case s->>'kind'
    when 'grid' then private.kw_grid_over(s)
    else (s->'c'->>0)::numeric <= 0 or (s->'c'->>1)::numeric <= 0 end;
$$;

-- settle both runs once the game is over (idempotent: kw_pay only pays an open ticket)
create or replace function private.kw_lsettle(p_host uuid, s jsonb) returns void language plpgsql volatile security definer set search_path to '' as $$
declare a public.kw_runs; v_res text; v_inv text; m1 int; m2 int;
begin
  select * into a from public.kw_runs where id = p_host;
  if a.finished_at is not null then return; end if;
  if coalesce((s->>'quit')::int, 0) > 0 then v_res := case (s->>'quit')::int when 1 then 'lose' else 'win' end; end if;
  if s->>'kind' = 'grid' then
    select count(*) filter (where e::int = 1), count(*) filter (where e::int = 2) into m1, m2 from jsonb_array_elements_text(s->'b') e;
    if v_res is null then
      v_res := case when private.kw_grid_line(s->'b', 1) then 'win' when private.kw_grid_line(s->'b', 2) then 'lose'
        when m1 > m2 then 'win' when m1 < m2 then 'lose' else 'draw' end;
    end if;
  else
    m1 := ceil((s->'c'->>0)::numeric)::int; m2 := ceil((s->'c'->>1)::numeric)::int;
    if v_res is null then v_res := case when (s->'c'->>0)::numeric <= 0 then 'lose' else 'win' end; end if;
  end if;
  v_inv := case v_res when 'win' then 'lose' when 'lose' then 'win' else 'draw' end;
  perform private.kw_pay(a.id, v_res, m1, m2);
  perform private.kw_pay(a.opp_run, v_inv, m2, m1);
end $$;

-- lock the host row, apply a run-out clock, settle if over; returns the state
create or replace function private.kw_lstep(p_host uuid) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare a public.kw_runs; s jsonb; t int; o int; v_now numeric := extract(epoch from clock_timestamp()); v_left numeric;
begin
  select * into a from public.kw_runs where id = p_host for update;
  s := a.bot;
  if a.finished_at is null and not private.kw_lover(s) then
    t := (s->>'turn')::int; o := 3 - t;
    v_left := (s->'c'->>(t - 1))::numeric - greatest(0, v_now - (s->>'ts')::numeric);
    if v_left <= 0 then
      s := jsonb_set(s, array['c', (t - 1)::text], '0'::jsonb);
      s := jsonb_set(s, '{log}', coalesce(s->'log', '[]') || jsonb_build_array(jsonb_build_object('s', t, 'c', coalesce((s->>'p')::int, -1), 'out', true)));
      s := jsonb_set(s - 'k' - 'pm' - 'q', '{p}', '-1'::jsonb);
      if s->>'kind' = 'grid' and (s->'c'->>(o - 1))::numeric > 0 then s := s || jsonb_build_object('turn', o, 'ts', v_now + 1.5); end if;
      update public.kw_runs set bot = s where id = a.id;
    end if;
  end if;
  if a.finished_at is null and private.kw_lover(s) then perform private.kw_lsettle(a.id, s); end if;
  return s;
end $$;

-- the state as seat p sees it (1 = me, 2 = opponent), log entries after index p_seen
create or replace function private.kw_lview(p_host uuid, s jsonb, p_seat int, p_seen int, p_sid uuid) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare v jsonb; r public.kw_runs; tk public.pearl_tickets; w public.pearl_wallets; v_now numeric := extract(epoch from clock_timestamp()); v_my boolean; v_i int; qq record;
begin
  v_my := (s->>'turn')::int = p_seat;
  v := jsonb_build_object('kind', s->>'kind', 'turn', case when v_my then 1 else 2 end,
    'c', case when p_seat = 1 then s->'c' else jsonb_build_array(s->'c'->1, s->'c'->0) end,
    'el', round(v_now - (s->>'ts')::numeric, 2), 'n', jsonb_array_length(coalesce(s->'log', '[]')),
    'log', coalesce((select jsonb_agg(case when p_seat = 1 then e else jsonb_set(e, '{s}', to_jsonb(3 - (e->>'s')::int)) end order by i)
      from jsonb_array_elements(coalesce(s->'log', '[]')) with ordinality x(e, i) where i > coalesce(p_seen, 0)), '[]'));
  if s->>'kind' = 'grid' then
    v := v || jsonb_build_object('p', coalesce((s->>'p')::int, -1),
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
    v := v || jsonb_build_object('end', jsonb_build_object('result', r.result, 'me', r.me, 'opp', r.opp, 'bal', w.bal,
      'got', case r.result when 'win' then tk.prize when 'draw' then tk.fee else 0 end, 'pts', case r.result when 'win' then 20 when 'draw' then 10 else 5 end,
      'line', case when s->>'kind' <> 'grid' then 0 when private.kw_grid_line(v->'b', 1) then 1 when private.kw_grid_line(v->'b', 2) then 2 else 0 end,
      'quit', case when coalesce((s->>'quit')::int, 0) = 0 then 0 when (s->>'quit')::int = p_seat then 1 else 2 end));
  end if;
  return v;
end $$;

-- start payload for any live run
create or replace function private.kw_live_pl(p_run uuid) returns jsonb language plpgsql volatile security definer set search_path to '' as $$
declare r public.kw_runs; o public.kw_runs; v_av text; v_host uuid; v_seat int; s jsonb;
begin
  select * into r from public.kw_runs where id = p_run;
  if r.kind = 'speed' then return private.kw_live_payload(p_run); end if;
  select * into o from public.kw_runs where id = r.opp_run;
  select av into v_av from public.arena_players where student_id = o.student_id;
  if r.bot ? 'host' then v_host := (r.bot->>'host')::uuid; v_seat := 2; else v_host := r.id; v_seat := 1; end if;
  select bot into s from public.kw_runs where id = v_host;
  return jsonb_build_object('run', r.id, 'live', true, 'kind', r.kind, 'lead', 4, 'top', s->'top',
    'first', case when (s->>'first')::int = v_seat then 1 else 2 end,
    'wait_ms', greatest(0, round(extract(epoch from r.started_at - clock_timestamp()) * 1000)),
    'opp', jsonb_build_object('n', private.arena_nick(o.student_id), 'av', coalesce(v_av, 'p1')),
    'st', private.kw_lview(v_host, s, v_seat, 0, r.student_id));
end $$;

-- questions for a new live game
create or replace function private.kw_lqids(p_kind text, p_isl int) returns uuid[] language plpgsql volatile security definer set search_path to '' as $$
declare v_lv text := (array['easy','medium','hard'])[p_isl % 3 + 1]; v_lc text; v_q uuid[] := '{}'; v_ids uuid[]; i int;
begin
  if p_kind = 'grid' then
    for i in 0..8 loop
      v_lc := case when i = 4 then (case v_lv when 'easy' then 'medium' else 'hard' end) else v_lv end;
      select array_agg(id) into v_ids from (
        select a.id from private.arena_q a join public.questions qq on qq.id = a.id
        where split_part(a.subj, ':', 1) in ('isl','sol','hist','cont','art','sport') and not (a.id = any(v_q)) and not a.game and a.level = v_lc and jsonb_array_length(qq.options) = 4 and coalesce(qq.payload->>'kind','') = '' and qq.image is null
        order by random() limit 3) z;
      if coalesce(array_length(v_ids, 1), 0) < 3 then raise exception 'no_questions'; end if;
      v_q := v_q || v_ids;
    end loop;
  else
    select array_agg(id) into v_q from (
      select a.id from private.arena_q a join public.questions qq on qq.id = a.id
      where split_part(a.subj, ':', 1) in ('isl','sol','hist','cont','art','sport') and not a.game and a.level = v_lv and jsonb_array_length(qq.options) = 4 and coalesce(qq.payload->>'kind','') = '' and qq.image is null
      order by random() limit 40) z;
    if coalesce(array_length(v_q, 1), 0) < 20 then raise exception 'no_questions'; end if;
  end if;
  return v_q;
end $$;

-- look for a player on the same card, widening the level band while waiting; called every ~1.5s
create or replace function public.kw_seek(p_token uuid, p_ticket uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; tk public.pearl_tickets; otk public.pearl_tickets; me public.kw_queue; o public.kw_queue; c jsonb; v_kind text; v_lv text; v_q uuid[]; v_keys int[] := '{}'; v_out jsonb := '[]'; q record; v_perm int[];
  v_a uuid; v_b uuid; v_st timestamptz; v_lvl int; v_age numeric := 0; v_first int; s jsonb; v_now numeric := extract(epoch from clock_timestamp());
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid;
  if not found or tk.status <> 'open' then raise exception 'bad_ticket'; end if;
  select * into me from public.kw_queue where student_id = v_sid for update;
  if found and me.run_id is not null then update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid; return private.kw_live_pl(me.run_id); end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then raise exception 'used_ticket'; end if;
  c := private.pearl_kw_cfg()->tk.isl; v_kind := c->>'t';
  if v_kind not in ('speed', 'grid', 'split') then raise exception 'bad_kind'; end if;
  v_lvl := private.pearl_lvl(v_sid);
  if me.student_id is not null and me.ticket_id = p_ticket then v_age := extract(epoch from now() - me.created_at); end if;
  -- a partner waiting on the same card, still polling, close enough in level for how long the two have waited
  for o in select * from public.kw_queue where isl = tk.isl and student_id <> v_sid and run_id is null and seen_at > now() - interval '5 seconds' and created_at > now() - interval '25 seconds'
      and abs(coalesce(lvl, v_lvl) - v_lvl) <= case when greatest(v_age, extract(epoch from now() - created_at)) < 5 then 5 when greatest(v_age, extract(epoch from now() - created_at)) < 10 then 15 else 1000 end
      order by abs(coalesce(lvl, v_lvl) - v_lvl), created_at for update skip locked loop
    select * into otk from public.pearl_tickets where id = o.ticket_id;
    if otk.status <> 'open' or exists (select 1 from public.kw_runs where ticket_id = o.ticket_id) then update public.kw_queue set seen_at = '-infinity' where student_id = o.student_id; continue; end if;
    v_st := now() + interval '4 seconds';
    if v_kind = 'speed' then
      v_lv := (array['easy','medium','hard'])[tk.isl % 3 + 1];
      select array_agg(id) into v_q from (
        select a.id from private.arena_q a join public.questions qq on qq.id = a.id
        where split_part(a.subj, ':', 1) in ('isl','sol','hist','cont','art','sport') and not a.game and a.level = v_lv and jsonb_array_length(qq.options) = 4 and coalesce(qq.payload->>'kind','') = '' and qq.image is null
        order by random() limit 10) z;
      if coalesce(array_length(v_q, 1), 0) < 10 then raise exception 'no_questions'; end if;
      for q in select qq.id, qq.body, qq.options, qq.correct_index from unnest(v_q) with ordinality u(id, n) join public.questions qq on qq.id = u.id order by u.n loop
        select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
        v_keys := v_keys || (array_position(v_perm, q.correct_index) - 1);
        v_out := v_out || jsonb_build_array(jsonb_build_object('b', q.body, 'o', (select jsonb_agg(q.options->p order by k) from unnest(v_perm) with ordinality w(p, k))));
      end loop;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, qj) values (v_sid, p_ticket, tk.isl, 'speed', v_q, v_keys, '[]', v_st, true, v_out) returning id into v_a;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, qj, opp_run) values (o.student_id, o.ticket_id, tk.isl, 'speed', v_q, v_keys, '[]', v_st, true, v_out, v_a) returning id into v_b;
    else
      v_q := private.kw_lqids(v_kind, tk.isl);
      select array_agg(qq.correct_index order by u.n) into v_keys from unnest(v_q) with ordinality u(id, n) join public.questions qq on qq.id = u.id;
      v_first := 1 + (random() < 0.5)::int;
      if v_kind = 'grid' then
        s := jsonb_build_object('live', true, 'kind', 'grid', 'b', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'u', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'c', '[60,60]'::jsonb, 'turn', v_first, 'ts', v_now + 4, 'p', -1,
          'top', (select to_jsonb(array_agg(x order by random())) from unnest(array['qaruh','awha','maradim','kubbar','umnaml','miskan','warba','failaka','bubiyan']) x), 'first', v_first, 'log', '[]'::jsonb);
      else
        s := private.kw_lq(jsonb_build_object('live', true, 'kind', 'split', 'c', '[30,30]'::jsonb, 'turn', v_first, 'ts', v_now + 4, 'n', 0, 'first', v_first, 'log', '[]'::jsonb), v_q);
      end if;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live) values (v_sid, p_ticket, tk.isl, v_kind, v_q, v_keys, s, v_st, true) returning id into v_a;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, opp_run) values (o.student_id, o.ticket_id, tk.isl, v_kind, v_q, v_keys, jsonb_build_object('host', v_a, 'seat', 2), v_st, true, v_a) returning id into v_b;
    end if;
    update public.kw_runs set opp_run = v_b where id = v_a;
    update public.kw_queue set run_id = v_b where student_id = o.student_id;
    update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid;
    return private.kw_live_pl(v_a);
  end loop;
  insert into public.kw_queue(student_id, ticket_id, isl, lvl) values (v_sid, p_ticket, tk.isl, v_lvl)
    on conflict (student_id) do update set seen_at = now(), isl = excluded.isl, lvl = excluded.lvl,
      created_at = case when public.kw_queue.ticket_id = excluded.ticket_id then public.kw_queue.created_at else now() end, ticket_id = excluded.ticket_id;
  return jsonb_build_object('wait', true);
end $$;

create or replace function public.kw_leave(p_token uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; me public.kw_queue;
begin
  v_sid := private.student_from_token(p_token);
  select * into me from public.kw_queue where student_id = v_sid for update;
  if not found then return jsonb_build_object('ok', true); end if;
  update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid;
  if me.run_id is not null then return private.kw_live_pl(me.run_id); end if;
  return jsonb_build_object('ok', true);
end $$;

-- poll (~every 0.8s): applies a run-out clock, returns the board/clocks/turn and the moves since p_seen
create or replace function public.kw_lpoll(p_token uuid, p_run uuid, p_seen int) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; h uuid; st int; s jsonb;
begin
  v_sid := private.student_from_token(p_token);
  select host, seat into h, st from private.kw_lseat(p_run, v_sid);
  s := private.kw_lstep(h);
  return private.kw_lview(h, s, st, p_seen, v_sid);
end $$;

-- grid: pick a cell on my turn (repeat of the same cell returns the same question)
create or replace function public.kw_lpick(p_token uuid, p_run uuid, p_cell int) returns jsonb
 language plpgsql security definer set search_path to '' as $$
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
    s := s || jsonb_build_object('p', p_cell, 'k', array_position(v_perm, a.keys[v_i + 1]) - 1, 'pm', to_jsonb(v_perm));
    s := jsonb_set(s, array['u', p_cell::text], to_jsonb((s->'u'->>p_cell)::int + 1));
    update public.kw_runs set bot = s where id = h;
  end if;
  select body, options into qq from public.questions where id = a.qids[v_i + 1];
  return jsonb_build_object('b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k)),
    'left', round(greatest(0, (s->'c'->>(st - 1))::numeric - greatest(0, extract(epoch from clock_timestamp()) - (s->>'ts')::numeric)), 1));
end $$;

-- answer on my turn (grid: the picked cell's question; split: the current question). p_el = time the phone measured (trusted within 3s)
create or replace function public.kw_lans(p_token uuid, p_run uuid, p_a int, p_el numeric default null) returns jsonb
 language plpgsql security definer set search_path to '' as $$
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
    if v_left <= 0.3 or p_a = -1 then v_left := 0;
    elsif v_cell >= 0 and p_a between 0 and 3 then
      v_ok := p_a = v_key;
      if v_ok then s := jsonb_set(s, array['b', v_cell::text], to_jsonb(st)); end if;
    end if;
    s := jsonb_set(s - 'k' - 'pm', '{p}', '-1'::jsonb);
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
end $$;

-- ✕ during a live game: I lose, the opponent wins
create or replace function public.kw_lquit(p_token uuid, p_run uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; h uuid; st int; s jsonb; a public.kw_runs;
begin
  v_sid := private.student_from_token(p_token);
  select host, seat into h, st from private.kw_lseat(p_run, v_sid);
  s := private.kw_lstep(h);
  select * into a from public.kw_runs where id = h;
  if a.finished_at is null then
    s := s || jsonb_build_object('quit', st);
    update public.kw_runs set bot = s where id = h;
    perform private.kw_lsettle(h, s);
  end if;
  return private.kw_lview(h, s, st, null, v_sid);
end $$;

-- refund sweep: a live grid/split game nobody finished is settled (clocks), not refunded
create or replace function private.pearl_sweep(p_sid uuid)
 returns integer language plpgsql security definer set search_path to '' as $$
declare t record; v_sum int := 0; w public.pearl_wallets; h uuid;
begin
  for h in select case when r.bot ? 'host' then (r.bot->>'host')::uuid else r.id end from public.kw_runs r
    where r.student_id = p_sid and r.live and r.kind in ('grid', 'split') and r.finished_at is null and r.started_at < now() - interval '30 seconds' loop
    perform private.kw_lstep(h);
  end loop;
  for t in select pt.id, pt.fee, r.id rid from public.pearl_tickets pt left join public.kw_runs r on r.ticket_id = pt.id
    where pt.student_id = p_sid and pt.status = 'open' and pt.created_at < now() - interval '5 minutes'
      and (r.id is null or (r.finished_at is null and not r.live and r.kind in ('grid', 'split') and jsonb_array_length(coalesce(r.ans, '[]'::jsonb)) = 0
           and coalesce((r.bot->>'p')::int, -1) < 0))
    for update of pt
  loop
    update public.pearl_tickets set status = 'refunded', settled_at = now() where id = t.id;
    if t.rid is not null then update public.kw_runs set finished_at = now(), result = 'void' where id = t.rid; end if;
    update public.pearl_wallets set bal = bal + t.fee where student_id = p_sid returning * into w;
    insert into public.pearl_log(student_id, delta, bal, reason, ref) values (p_sid, t.fee, w.bal, 'refund_unplayed', t.id);
    v_sum := v_sum + t.fee;
  end loop;
  return v_sum;
end $$;

revoke all on function public.kw_lpoll(uuid, uuid, int), public.kw_lpick(uuid, uuid, int), public.kw_lans(uuid, uuid, int, numeric), public.kw_lquit(uuid, uuid) from public;
grant execute on function public.kw_seek(uuid, uuid), public.kw_leave(uuid), public.kw_lpoll(uuid, uuid, int), public.kw_lpick(uuid, uuid, int), public.kw_lans(uuid, uuid, int, numeric), public.kw_lquit(uuid, uuid) to anon, authenticated;
revoke all on function private.kw_lseat(uuid, uuid), private.kw_lq(jsonb, uuid[]), private.kw_lover(jsonb), private.kw_lsettle(uuid, jsonb), private.kw_lstep(uuid), private.kw_lview(uuid, jsonb, int, int, uuid), private.kw_live_pl(uuid), private.kw_lqids(text, int) from public;
