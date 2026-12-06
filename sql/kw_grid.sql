-- «شبكة الجزيرة» on Kuwait islands 4-6 (Khalid 2026-12-06, «تطوير ٢»). ADDITIVE ONLY (new functions; reuses public.kw_runs with kind 'grid').
-- 3x3 quiz tic-tac-toe, one Kuwait topic per cell. Turns alternate; each player has his OWN 60s clock that runs only on his turn.
-- Right answer takes the cell, wrong leaves it empty and passes the turn. Three in a line wins, else most cells; equal = draw.
-- First player alternates per student (one game he starts, the next the opponent starts).
-- State lives in kw_runs.bot: {b:[9] 0 empty/1 me/2 op, u:[9] questions used per cell, c:[me,op] seconds left, turn 1|2, ts epoch turn start, p picked cell|-1, end bool}
-- qids/keys hold 3 questions per cell: index cell*3 + k.

create or replace function private.kw_grid_line(b jsonb, p int) returns boolean language sql immutable set search_path to '' as $$
  select exists (select 1 from (values (0,1,2),(3,4,5),(6,7,8),(0,3,6),(1,4,7),(2,5,8),(0,4,8),(2,4,6)) l(x,y,z)
    where (b->>x)::int = p and (b->>y)::int = p and (b->>z)::int = p);
$$;

create or replace function private.kw_grid_full(b jsonb) returns boolean language sql immutable set search_path to '' as $$
  select not exists (select 1 from jsonb_array_elements_text(b) e where e::int = 0);
$$;

-- is the game over?
create or replace function private.kw_grid_over(s jsonb) returns boolean language sql immutable set search_path to '' as $$
  select private.kw_grid_line(s->'b', 1) or private.kw_grid_line(s->'b', 2) or private.kw_grid_full(s->'b')
    or ((s->'c'->>0)::numeric <= 0 and (s->'c'->>1)::numeric <= 0);
$$;

-- bot plays while it is its turn; returns new state and the moves for the client to animate
create or replace function private.kw_grid_bot(s jsonb, isl int) returns jsonb language plpgsql volatile set search_path to '' as $$
declare mv jsonb := '[]'; v_c int; v_t numeric; v_ok boolean; v_acc numeric; v_at numeric; b jsonb; k int; cand int[]; i int;
begin
  v_acc := (array[0.72, 0.64, 0.56])[isl % 3 + 1];
  v_at := (s->>'ts')::numeric;
  while (s->>'turn')::int = 2 and not private.kw_grid_over(s) loop
    b := s->'b';
    v_t := round((3.5 + random() * 5.5)::numeric, 1);
    if v_t >= (s->'c'->>1)::numeric then
      v_t := (s->'c'->>1)::numeric; v_at := v_at + v_t;
      s := jsonb_set(s, '{c,1}', '0'::jsonb);
      mv := mv || jsonb_build_array(jsonb_build_object('c', -1, 't', v_t, 'out', true));
    else
      v_c := null;
      -- win, then block, then centre, then corners, then any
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
      v_ok := random() < v_acc - case when v_c = 4 then 0.08 else 0 end;
      s := jsonb_set(s, '{c,1}', to_jsonb((s->'c'->>1)::numeric - v_t));
      if v_ok then s := jsonb_set(s, array['b', v_c::text], '2'::jsonb); end if;
      v_at := v_at + v_t + 1.2; -- 1.2s for the client to show the answer
      mv := mv || jsonb_build_array(jsonb_build_object('c', v_c, 't', v_t, 'ok', v_ok));
    end if;
    -- next turn: the student if he still has time, else the bot again
    if (s->'c'->>0)::numeric > 0 then s := jsonb_set(s, '{turn}', '1'::jsonb); end if;
  end loop;
  if (s->>'turn')::int = 2 and (s->'c'->>1)::numeric <= 0 and (s->'c'->>0)::numeric > 0 then s := jsonb_set(s, '{turn}', '1'::jsonb); end if;
  s := jsonb_set(s, '{ts}', to_jsonb(v_at));
  return jsonb_build_object('s', s, 'mv', mv);
end $$;

-- settle when over: line wins, else most cells, equal = draw
create or replace function private.kw_grid_settle(p_run uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.kw_runs; s jsonb; tk public.pearl_tickets; w public.pearl_wallets; v_me int; v_op int; v_res text; v_got int := 0; v_pts int; v_rc int; v_ln int := 0;
begin
  select * into r from public.kw_runs where id = p_run for update; s := r.bot;
  select count(*) filter (where e::int = 1), count(*) filter (where e::int = 2) into v_me, v_op from jsonb_array_elements_text(s->'b') e;
  if private.kw_grid_line(s->'b', 1) then v_res := 'win'; v_ln := 1;
  elsif private.kw_grid_line(s->'b', 2) then v_res := 'lose'; v_ln := 2;
  elsif v_me > v_op then v_res := 'win'; elsif v_me < v_op then v_res := 'lose'; else v_res := 'draw'; end if;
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
  return jsonb_build_object('result', v_res, 'me', v_me, 'opp', v_op, 'line', v_ln, 'got', v_got, 'bal', w.bal, 'pts', v_pts);
end $$;

create or replace function public.kw_grid_start(p_token uuid, p_ticket uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; tk public.pearl_tickets; c jsonb; v_lv text; v_lc text; v_top text[]; v_q uuid[] := '{}'; v_keys int[] := '{}'; v_ids uuid[]; q record;
  v_first int; s jsonb; bt jsonb; v_run uuid; i int; v_now numeric := extract(epoch from clock_timestamp());
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid for update;
  if not found or tk.status <> 'open' then raise exception 'bad_ticket'; end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then raise exception 'used_ticket'; end if;
  c := private.pearl_kw_cfg()->tk.isl;
  if c->>'t' <> 'grid' then raise exception 'not_grid'; end if;
  v_lv := (array['easy','medium','hard'])[tk.isl % 3 + 1];
  select array_agg(x order by random()) into v_top from unnest(array['qaruh','awha','maradim','kubbar','umnaml','miskan','warba','failaka','bubiyan']) x;
  for i in 0..8 loop
    v_lc := case when i = 4 then (case v_lv when 'easy' then 'medium' else 'hard' end) else v_lv end; -- centre is harder
    select array_agg(id) into v_ids from (
      select a.id from private.arena_q a join public.questions qq on qq.id = a.id
      where a.subj like 'isl:%' and not (a.id = any(v_q)) and not a.game and a.level = v_lc and jsonb_array_length(qq.options) = 4 and coalesce(qq.payload->>'kind','') = '' and qq.image is null
      order by random() limit 3) z;
    if coalesce(array_length(v_ids, 1), 0) < 3 then raise exception 'no_questions'; end if;
    v_q := v_q || v_ids;
  end loop;
  for q in select qq.correct_index from unnest(v_q) with ordinality u(id, n) join public.questions qq on qq.id = u.id order by u.n loop
    v_keys := v_keys || q.correct_index; -- options are shuffled when served (kw_grid_pick); keys fixed there
  end loop;
  v_first := case when (select count(*) from public.kw_runs where student_id = v_sid and kind = 'grid') % 2 = 0 then 1 else 2 end;
  s := jsonb_build_object('b', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'u', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'c', '[60,60]'::jsonb, 'turn', v_first, 'ts', v_now + 4, 'p', -1, 'top', to_jsonb(v_top), 'first', v_first);
  bt := private.kw_grid_bot(s, tk.isl); s := bt->'s';
  insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot) values (v_sid, p_ticket, tk.isl, 'grid', v_q, v_keys, s) returning id into v_run;
  return jsonb_build_object('run', v_run, 'top', to_jsonb(v_top), 'first', v_first, 'mv', bt->'mv', 'b', s->'b', 'c', s->'c', 'turn', s->'turn', 'lead', 4);
end $$;

-- student picks an empty cell on his turn: returns the question with shuffled options
create or replace function public.kw_grid_pick(p_token uuid, p_run uuid, p_cell int) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; r public.kw_runs; s jsonb; v_i int; qq record; v_perm int[]; v_left numeric;
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and kind = 'grid' for update;
  if not found or r.finished_at is not null then raise exception 'bad_run'; end if;
  s := r.bot;
  if (s->>'turn')::int <> 1 or p_cell not between 0 and 8 or (s->'b'->>p_cell)::int <> 0 then raise exception 'bad_move'; end if;
  if (s->>'p')::int >= 0 then raise exception 'picked'; end if;
  v_i := p_cell * 3 + ((s->'u'->>p_cell)::int % 3);
  select body, options, correct_index into qq from public.questions where id = r.qids[v_i + 1];
  select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
  s := jsonb_set(jsonb_set(jsonb_set(s, '{p}', to_jsonb(p_cell)), array['u', p_cell::text], to_jsonb((s->'u'->>p_cell)::int + 1)), '{k}', to_jsonb(array_position(v_perm, qq.correct_index) - 1));
  update public.kw_runs set bot = s where id = r.id;
  v_left := (s->'c'->>0)::numeric - greatest(0, extract(epoch from clock_timestamp()) - (s->>'ts')::numeric);
  return jsonb_build_object('b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k)), 'left', round(greatest(0, v_left), 1));
end $$;

-- student answers (p_a 0-3) or runs out of time (p_a = -1, with or without a pick); then the bot plays; settles when over
create or replace function public.kw_grid_answer(p_token uuid, p_run uuid, p_a int) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; r public.kw_runs; s jsonb; v_el numeric; v_left numeric; v_ok boolean := false; v_key int := -1; v_cell int; bt jsonb; v_now numeric := extract(epoch from clock_timestamp()); v_end jsonb;
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and kind = 'grid' for update;
  if not found or r.finished_at is not null then raise exception 'bad_run'; end if;
  s := r.bot;
  if (s->>'turn')::int <> 1 then raise exception 'not_your_turn'; end if;
  v_el := greatest(0, v_now - (s->>'ts')::numeric);
  v_left := (s->'c'->>0)::numeric - v_el;
  v_cell := (s->>'p')::int;
  if v_left <= 0.3 then v_left := 0; -- his minute is over: this answer does not count (0.3s grace for the network)
  elsif v_cell >= 0 and p_a between 0 and 3 then
    v_key := (s->>'k')::int; v_ok := p_a = v_key;
    if v_ok then s := jsonb_set(s, array['b', v_cell::text], '1'::jsonb); end if;
  elsif p_a = -1 then v_left := 0; -- client says his clock ran out
  end if;
  if v_cell >= 0 and v_key < 0 then v_key := (s->>'k')::int; end if;
  s := jsonb_set(jsonb_set(jsonb_set(s, '{c,0}', to_jsonb(round(greatest(0, v_left), 1))), '{p}', '-1'::jsonb), '{ts}', to_jsonb(v_now + 1.2));
  s := s - 'k';
  if (s->'c'->>1)::numeric > 0 then s := jsonb_set(s, '{turn}', '2'::jsonb); end if;
  bt := private.kw_grid_bot(s, r.isl); s := bt->'s';
  update public.kw_runs set bot = s, ans = coalesce(ans, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('c', v_cell, 'a', p_a, 'ok', v_ok, 'el', round(v_el, 1))) where id = r.id;
  if private.kw_grid_over(s) then v_end := private.kw_grid_settle(r.id); end if;
  return jsonb_build_object('ok', v_ok, 'key', v_key, 'b', s->'b', 'c', s->'c', 'turn', s->'turn', 'mv', bt->'mv', 'end', v_end);
end $$;

revoke all on function private.kw_grid_settle(uuid) from public;
revoke all on function public.kw_grid_start(uuid, uuid), public.kw_grid_pick(uuid, uuid, int), public.kw_grid_answer(uuid, uuid, int) from public;
grant execute on function public.kw_grid_start(uuid, uuid), public.kw_grid_pick(uuid, uuid, int), public.kw_grid_answer(uuid, uuid, int) to anon, authenticated;
