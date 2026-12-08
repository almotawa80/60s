-- Speed challenge on Kuwait islands 1-3 (Khalid 2026-12-06, «تطوير ٢»). ADDITIVE ONLY.
-- 10 mixed Kuwait questions, 60 seconds, vs a generated opponent (النوخذة). Score = correct answers; tie → who reached it first.
-- Win = prize + 20 arena points, draw = fee back + 10, loss = 5 points.
create table if not exists public.kw_runs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  ticket_id uuid not null unique references public.pearl_tickets(id) on delete cascade,
  isl smallint not null, kind text not null,
  qids uuid[] not null, keys int[] not null, bot jsonb not null,
  started_at timestamptz not null default now(), finished_at timestamptz,
  me int, opp int, result text, ans jsonb);
create index if not exists kw_runs_sid on public.kw_runs(student_id, started_at desc);
alter table public.kw_runs enable row level security;

create or replace function public.kw_speed_start(p_token uuid, p_ticket uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; tk public.pearl_tickets; c jsonb; v_lv text; v_q uuid[]; v_keys int[] := '{}'; v_out jsonb := '[]'; q record; v_perm int[]; v_bot jsonb := '[]'; v_t numeric := 0; v_acc numeric; v_run uuid; i int := 0;
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid for update;
  if not found or tk.status <> 'open' then raise exception 'bad_ticket'; end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then raise exception 'used_ticket'; end if;
  c := private.pearl_kw_cfg()->tk.isl;
  if c->>'t' <> 'speed' then raise exception 'not_speed'; end if;
  v_lv := (array['easy','medium','hard'])[tk.isl % 3 + 1];
  v_acc := (array[0.78, 0.68, 0.58])[tk.isl % 3 + 1];
  select array_agg(id) into v_q from (
    select a.id from private.arena_q a join public.questions qq on qq.id = a.id
    where a.subj like 'isl:%' and not a.game and a.level = v_lv and jsonb_array_length(qq.options) = 4 and coalesce(qq.payload->>'kind','') = '' and qq.image is null
    order by random() limit 10) z;
  if coalesce(array_length(v_q, 1), 0) < 10 then raise exception 'no_questions'; end if;
  for q in select qq.id, qq.body, qq.options, qq.correct_index from unnest(v_q) with ordinality u(id, n) join public.questions qq on qq.id = u.id order by u.n loop
    select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
    v_keys := v_keys || (array_position(v_perm, q.correct_index) - 1);
    v_out := v_out || jsonb_build_array(jsonb_build_object('b', q.body, 'o', (select jsonb_agg(q.options->p order by k) from unnest(v_perm) with ordinality w(p, k))));
  end loop;
  for i in 1..10 loop
    v_t := v_t + round((3.4 + random() * 4.0)::numeric, 1);
    exit when v_t > 60;
    v_bot := v_bot || jsonb_build_array(jsonb_build_object('t', v_t, 'ok', random() < v_acc));
  end loop;
  insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot) values (v_sid, p_ticket, tk.isl, 'speed', v_q, v_keys, v_bot) returning id into v_run;
  return jsonb_build_object('run', v_run, 'q', v_out, 'k', (select jsonb_agg((k + 7 * n) % 4 order by n) from unnest(v_keys) with ordinality u(k, n)), 'bot', v_bot, 'secs', 60);
end $$;

create or replace function public.kw_speed_finish(p_token uuid, p_run uuid, p_ans jsonb) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; r public.kw_runs; tk public.pearl_tickets; w public.pearl_wallets; a jsonb; v_me int := 0; v_meT numeric := 0; v_op int := 0; v_opT numeric := 0; v_prev numeric := -1; v_n int := 0;
  v_res text; v_got int := 0; v_pts int; v_el numeric; v_rc int;
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid for update;
  if not found then raise exception 'bad_run'; end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'result', r.result, 'me', r.me, 'opp', r.opp); end if;
  v_el := extract(epoch from now() - r.started_at);
  for a in select * from jsonb_array_elements(coalesce(p_ans, '[]')) limit 10 loop
    exit when (a->>'t')::numeric > 60 or (a->>'t')::numeric < v_prev or (a->>'t')::numeric > v_el + 5;
    v_prev := (a->>'t')::numeric;
    if (a->>'a')::int = r.keys[v_n + 1] then v_me := v_me + 1; v_meT := v_prev; end if;
    v_n := v_n + 1;
  end loop;
  for a in select * from jsonb_array_elements(r.bot) loop
    if (a->>'ok')::boolean then v_op := v_op + 1; v_opT := (a->>'t')::numeric; end if;
  end loop;
  v_res := case when v_me > v_op then 'win' when v_me < v_op then 'lose' when v_me = 0 then 'draw' when v_meT < v_opT then 'win' when v_meT > v_opT then 'lose' else 'draw' end;
  update public.kw_runs set finished_at = now(), me = v_me, opp = v_op, result = v_res, ans = p_ans where id = r.id;
  select * into tk from public.pearl_tickets where id = r.ticket_id for update;
  v_got := case v_res when 'win' then tk.prize when 'draw' then tk.fee else 0 end;
  update public.pearl_tickets set status = case v_res when 'win' then 'won' when 'draw' then 'draw' else 'lost' end, settled_at = now() where id = tk.id and status = 'open';
  get diagnostics v_rc = row_count;
  w := private.pearl_wallet(v_sid);
  if v_got > 0 and v_rc > 0 then
    update public.pearl_wallets set bal = bal + v_got where student_id = v_sid returning * into w;
    insert into public.pearl_log(student_id, delta, bal, reason, ref) values (v_sid, v_got, w.bal, case v_res when 'win' then 'prize' else 'refund' end, tk.id);
  end if;
  v_pts := case v_res when 'win' then 20 when 'draw' then 10 else 5 end;
  insert into public.arena_players(student_id, pts, wins, games) values (v_sid, v_pts, (v_res = 'win')::int, 1)
    on conflict (student_id) do update set pts = public.arena_players.pts + v_pts, wins = public.arena_players.wins + (v_res = 'win')::int, games = public.arena_players.games + 1, updated_at = now();
  return jsonb_build_object('ok', true, 'result', v_res, 'me', v_me, 'opp', v_op, 'got', v_got, 'bal', w.bal, 'pts', v_pts);
end $$;

revoke all on function public.kw_speed_start(uuid, uuid), public.kw_speed_finish(uuid, uuid, jsonb) from public;
grant execute on function public.kw_speed_start(uuid, uuid), public.kw_speed_finish(uuid, uuid, jsonb) to anon, authenticated;
