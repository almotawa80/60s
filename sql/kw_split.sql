-- «الدقيقة المقسومة» on Kuwait islands 7-9 (Khalid 2026-12-06, «تطوير ٢»). ADDITIVE ONLY (new functions; reuses public.kw_runs with kind 'split').
-- Chess clock: 30s each, your clock runs only on your turn. One question per turn, the turn passes after every answer.
-- Wrong answer = -5s. First clock to reach 0 loses. Mixed Kuwait questions by island difficulty. First player alternates per student.
-- State in kw_runs.bot: {c:[me,op] seconds, turn 1|2, ts epoch when the current turn started, n questions served, k key of the served question}

create or replace function private.kw_pay(p_run uuid, p_res text, p_me int, p_op int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.kw_runs; tk public.pearl_tickets; w public.pearl_wallets; v_got int := 0; v_pts int; v_rc int;
begin
  select * into r from public.kw_runs where id = p_run for update;
  update public.kw_runs set finished_at = now(), me = p_me, opp = p_op, result = p_res where id = r.id and finished_at is null;
  select * into tk from public.pearl_tickets where id = r.ticket_id for update;
  v_got := case p_res when 'win' then tk.prize when 'draw' then tk.fee else 0 end;
  update public.pearl_tickets set status = case p_res when 'win' then 'won' when 'draw' then 'draw' else 'lost' end, settled_at = now() where id = tk.id and status = 'open';
  get diagnostics v_rc = row_count;
  w := private.pearl_wallet(r.student_id);
  if v_got > 0 and v_rc > 0 then
    update public.pearl_wallets set bal = bal + v_got where student_id = r.student_id returning * into w;
    insert into public.pearl_log(student_id, delta, bal, reason, ref) values (r.student_id, v_got, w.bal, case p_res when 'win' then 'prize' else 'refund' end, tk.id);
  end if;
  v_pts := case p_res when 'win' then 20 when 'draw' then 10 else 5 end;
  if v_rc > 0 then
    insert into public.arena_players(student_id, pts, wins, games) values (r.student_id, v_pts, (p_res = 'win')::int, 1)
      on conflict (student_id) do update set pts = public.arena_players.pts + v_pts, wins = public.arena_players.wins + (p_res = 'win')::int, games = public.arena_players.games + 1, updated_at = now();
  end if;
  return jsonb_build_object('result', p_res, 'me', p_me, 'opp', p_op, 'got', v_got, 'bal', w.bal, 'pts', v_pts);
end $$;

-- serve the next question to the student: shuffled options, key kept in state
create or replace function private.kw_split_q(p_run uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.kw_runs; s jsonb; qq record; v_perm int[]; v_n int;
begin
  select * into r from public.kw_runs where id = p_run for update; s := r.bot; v_n := (s->>'n')::int;
  select body, options, correct_index into qq from public.questions where id = r.qids[(v_n % array_length(r.qids, 1)) + 1];
  select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
  s := jsonb_set(jsonb_set(s, '{n}', to_jsonb(v_n + 1)), '{k}', to_jsonb(array_position(v_perm, qq.correct_index) - 1));
  update public.kw_runs set bot = s where id = r.id;
  return jsonb_build_object('n', v_n + 1, 'b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k)));
end $$;

-- the opponent's turn: thinks t seconds, right or wrong (-5s); may run out
create or replace function private.kw_split_bot(s jsonb, isl int) returns jsonb language plpgsql volatile set search_path to '' as $$
declare v_t numeric; v_ok boolean; v_acc numeric; v_left numeric; mv jsonb;
begin
  v_acc := (array[0.74, 0.66, 0.58])[isl % 3 + 1];
  v_t := round((2.2 + random() * 4.3)::numeric, 1);
  v_left := (s->'c'->>1)::numeric;
  if v_t >= v_left then
    mv := jsonb_build_object('t', v_left, 'out', true); v_left := 0;
  else
    v_ok := random() < v_acc; v_left := v_left - v_t - case when v_ok then 0 else 5 end;
    mv := jsonb_build_object('t', v_t, 'ok', v_ok, 'out', v_left <= 0); v_left := greatest(0, v_left);
  end if;
  s := jsonb_set(s, '{c,1}', to_jsonb(round(v_left, 1)));
  s := jsonb_set(s, '{ts}', to_jsonb((s->>'ts')::numeric + (mv->>'t')::numeric + 1.2)); -- 1.2s to show his answer
  s := jsonb_set(s, '{turn}', '1'::jsonb);
  return jsonb_build_object('s', s, 'mv', mv);
end $$;

create or replace function public.kw_split_start(p_token uuid, p_ticket uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; tk public.pearl_tickets; c jsonb; v_lv text; v_q uuid[]; v_keys int[]; v_first int; s jsonb; bt jsonb; mv jsonb; v_run uuid; q jsonb; v_end jsonb; v_now numeric := extract(epoch from clock_timestamp());
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid for update;
  if not found or tk.status <> 'open' then raise exception 'bad_ticket'; end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then raise exception 'used_ticket'; end if;
  c := private.pearl_kw_cfg()->tk.isl;
  if c->>'t' <> 'split' then raise exception 'not_split'; end if;
  v_lv := (array['easy','medium','hard'])[tk.isl % 3 + 1];
  select array_agg(id), array_agg(ci) into v_q, v_keys from (
    select a.id, qq.correct_index ci from private.arena_q a join public.questions qq on qq.id = a.id
    where a.subj like 'isl:%' and not a.game and a.level = v_lv and jsonb_array_length(qq.options) = 4 and coalesce(qq.payload->>'kind','') = '' and qq.image is null
    order by random() limit 30) z;
  if coalesce(array_length(v_q, 1), 0) < 20 then raise exception 'no_questions'; end if;
  v_first := case when (select count(*) from public.kw_runs where student_id = v_sid and kind = 'split') % 2 = 0 then 1 else 2 end;
  s := jsonb_build_object('c', '[30,30]'::jsonb, 'turn', v_first, 'ts', v_now + 4, 'n', 0, 'first', v_first);
  if v_first = 2 then bt := private.kw_split_bot(s, tk.isl); s := bt->'s'; mv := bt->'mv'; end if;
  insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot) values (v_sid, p_ticket, tk.isl, 'split', v_q, v_keys, s) returning id into v_run;
  if (s->'c'->>1)::numeric <= 0 then v_end := private.kw_pay(v_run, 'win', 30, 0); else q := private.kw_split_q(v_run); end if;
  return jsonb_build_object('run', v_run, 'first', v_first, 'c', s->'c', 'mv', mv, 'q', q, 'lead', 4, 'end', v_end);
end $$;

-- student answers (0-3) or says his clock ran out (-1); then the opponent plays his turn
create or replace function public.kw_split_answer(p_token uuid, p_run uuid, p_a int) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; r public.kw_runs; s jsonb; v_el numeric; v_left numeric; v_ok boolean := false; v_key int; bt jsonb; mv jsonb; q jsonb; v_end jsonb; v_now numeric := extract(epoch from clock_timestamp());
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and kind = 'split' for update;
  if not found or r.finished_at is not null then raise exception 'bad_run'; end if;
  s := r.bot;
  if (s->>'turn')::int <> 1 then raise exception 'not_your_turn'; end if;
  v_el := greatest(0, v_now - (s->>'ts')::numeric);
  v_left := (s->'c'->>0)::numeric - v_el;
  v_key := (s->>'k')::int;
  if v_left <= 0.3 or p_a < 0 then v_left := 0; -- 0.3s grace for the network
  else v_ok := p_a = v_key; if not v_ok then v_left := v_left - 5; end if;
  end if;
  v_left := greatest(0, round(v_left, 1));
  s := jsonb_set(jsonb_set(s, '{c,0}', to_jsonb(v_left)), '{ts}', to_jsonb(v_now + 1.2)) - 'k';
  update public.kw_runs set ans = coalesce(ans, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('a', p_a, 'ok', v_ok, 'el', round(v_el, 1))) where id = r.id;
  if v_left <= 0 then
    update public.kw_runs set bot = s where id = r.id;
    v_end := private.kw_pay(r.id, 'lose', 0, ceil((s->'c'->>1)::numeric)::int);
  else
    s := jsonb_set(s, '{turn}', '2'::jsonb);
    bt := private.kw_split_bot(s, r.isl); s := bt->'s'; mv := bt->'mv';
    update public.kw_runs set bot = s where id = r.id;
    if (s->'c'->>1)::numeric <= 0 then v_end := private.kw_pay(r.id, 'win', ceil(v_left)::int, 0);
    else q := private.kw_split_q(r.id); end if;
  end if;
  return jsonb_build_object('ok', v_ok, 'key', v_key, 'c', s->'c', 'mv', mv, 'q', q, 'end', v_end);
end $$;

revoke all on function private.kw_pay(uuid, text, int, int), private.kw_split_q(uuid) from public;
revoke all on function public.kw_split_start(uuid, uuid), public.kw_split_answer(uuid, uuid, int) from public;
grant execute on function public.kw_split_start(uuid, uuid), public.kw_split_answer(uuid, uuid, int) to anon, authenticated;
