-- Real opponent for «تحدي السرعة» (Khalid 2026-12-06: search 15s for a real player, else the bot). ADDITIVE ONLY.
-- Two players on the same price card (same pearl_kw_cfg index) are paired; both get the same 10 questions and start together.
alter table public.kw_runs add column if not exists live boolean not null default false;
alter table public.kw_runs add column if not exists opp_run uuid;
alter table public.kw_runs add column if not exists qj jsonb;
alter table public.kw_runs add column if not exists prog jsonb not null default '[]';
alter table public.kw_runs add column if not exists done_at timestamptz;

create table if not exists public.kw_queue (
  student_id uuid primary key references public.students(id) on delete cascade,
  ticket_id uuid not null references public.pearl_tickets(id) on delete cascade,
  isl smallint not null,
  created_at timestamptz not null default now(), seen_at timestamptz not null default now(),
  run_id uuid);
create index if not exists kw_queue_isl on public.kw_queue(isl, created_at);
alter table public.kw_queue enable row level security;

-- what a player needs to start a live run
create or replace function private.kw_live_payload(p_run uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.kw_runs; o public.kw_runs; v_av text;
begin
  select * into r from public.kw_runs where id = p_run; select * into o from public.kw_runs where id = r.opp_run;
  select av into v_av from public.arena_players where student_id = o.student_id;
  return jsonb_build_object('run', r.id, 'live', true, 'q', r.qj, 'secs', 60,
    'k', (select jsonb_agg((k + 7 * n) % 4 order by n) from unnest(r.keys) with ordinality u(k, n)),
    'wait_ms', greatest(0, round(extract(epoch from r.started_at - clock_timestamp()) * 1000)),
    'opp', jsonb_build_object('n', private.arena_nick(o.student_id), 'av', coalesce(v_av, 'p1')));
end $$;

-- score a list of answers [{a,t}] against the keys: correct count and time of the last correct
create or replace function private.kw_sp_score(p_ans jsonb, p_keys int[], p_el numeric) returns numeric[] language plpgsql immutable set search_path to '' as $$
declare a jsonb; v_prev numeric := -1; v_n int := 0; v_me int := 0; v_t numeric := 0;
begin
  for a in select * from jsonb_array_elements(coalesce(p_ans, '[]')) limit 10 loop
    exit when (a->>'t')::numeric > 60 or (a->>'t')::numeric < v_prev or (a->>'t')::numeric > p_el + 5;
    v_prev := (a->>'t')::numeric;
    if (a->>'a')::int = p_keys[v_n + 1] then v_me := v_me + 1; v_t := v_prev; end if;
    v_n := v_n + 1;
  end loop;
  return array[v_me, v_t];
end $$;

-- look for a player on the same card; called every ~1.5s by the search screen
create or replace function public.kw_seek(p_token uuid, p_ticket uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; tk public.pearl_tickets; otk public.pearl_tickets; me public.kw_queue; o public.kw_queue; c jsonb; v_lv text; v_q uuid[]; v_keys int[] := '{}'; v_out jsonb := '[]'; q record; v_perm int[];
  v_a uuid; v_b uuid; v_st timestamptz;
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid;
  if not found or tk.status <> 'open' then raise exception 'bad_ticket'; end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then
    select * into me from public.kw_queue where student_id = v_sid;
    if found and me.run_id is not null then update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid; return private.kw_live_payload(me.run_id); end if;
    raise exception 'used_ticket'; end if;
  c := private.pearl_kw_cfg()->tk.isl;
  if c->>'t' <> 'speed' then raise exception 'not_speed'; end if;
  select * into me from public.kw_queue where student_id = v_sid for update;
  if found and me.run_id is not null then update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid; return private.kw_live_payload(me.run_id); end if;
  -- a partner waiting on the same card, still polling
  for o in select * from public.kw_queue where isl = tk.isl and student_id <> v_sid and run_id is null and seen_at > now() - interval '5 seconds' and created_at > now() - interval '25 seconds'
      order by created_at for update skip locked loop
    select * into otk from public.pearl_tickets where id = o.ticket_id;
    if otk.status <> 'open' or exists (select 1 from public.kw_runs where ticket_id = o.ticket_id) then update public.kw_queue set seen_at = '-infinity' where student_id = o.student_id; continue; end if;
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
    v_st := now() + interval '4 seconds';
    insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, qj) values (v_sid, p_ticket, tk.isl, 'speed', v_q, v_keys, '[]', v_st, true, v_out) returning id into v_a;
    insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, qj, opp_run) values (o.student_id, o.ticket_id, tk.isl, 'speed', v_q, v_keys, '[]', v_st, true, v_out, v_a) returning id into v_b;
    update public.kw_runs set opp_run = v_b where id = v_a;
    update public.kw_queue set run_id = v_b where student_id = o.student_id;
    update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid;
    return private.kw_live_payload(v_a);
  end loop;
  insert into public.kw_queue(student_id, ticket_id, isl) values (v_sid, p_ticket, tk.isl)
    on conflict (student_id) do update set seen_at = now(), isl = excluded.isl,
      created_at = case when public.kw_queue.ticket_id = excluded.ticket_id then public.kw_queue.created_at else now() end, ticket_id = excluded.ticket_id;
  return jsonb_build_object('wait', true);
end $$;

-- (rows are never deleted: a used/left row is marked stale with seen_at = -infinity)
-- stop searching (after 15s or cancel); if a partner already paired us, the match is returned instead
create or replace function public.kw_leave(p_token uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; me public.kw_queue;
begin
  v_sid := private.student_from_token(p_token);
  select * into me from public.kw_queue where student_id = v_sid for update;
  if not found then return jsonb_build_object('ok', true); end if;
  update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid;
  if me.run_id is not null then return private.kw_live_payload(me.run_id); end if;
  return jsonb_build_object('ok', true);
end $$;

-- every second during a live run: send my answers so far, get the opponent's (right/wrong + time only)
create or replace function public.kw_speed_tick(p_token uuid, p_run uuid, p_ans jsonb) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; r public.kw_runs; o public.kw_runs; v_src jsonb;
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and live;
  if not found then raise exception 'bad_run'; end if;
  if r.done_at is null and jsonb_typeof(p_ans) = 'array' and jsonb_array_length(p_ans) <= 10 then update public.kw_runs set prog = p_ans where id = r.id; end if;
  select * into o from public.kw_runs where id = r.opp_run;
  v_src := case when o.done_at is not null then o.ans else o.prog end;
  return jsonb_build_object('o', coalesce((select jsonb_agg(jsonb_build_object('t', (e->>'t')::numeric, 'ok', (e->>'a')::int = r.keys[n::int]) order by n)
      from jsonb_array_elements(coalesce(v_src, '[]')) with ordinality x(e, n) where n <= 10), '[]'), 'done', o.done_at is not null);
end $$;

-- end of a live run: store my answers; when both are done (or the other is 6s past the minute) both runs are scored and paid
create or replace function public.kw_live_finish(p_token uuid, p_run uuid, p_ans jsonb) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; r public.kw_runs; o public.kw_runs; tk public.pearl_tickets; w public.pearl_wallets; a numeric[]; b numeric[]; v_res text; v_inv text; x jsonb;
begin
  v_sid := private.student_from_token(p_token);
  perform 1 from public.kw_runs where id in (select id from public.kw_runs where id = p_run union select opp_run from public.kw_runs where id = p_run) order by id for update;
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and live;
  if not found then raise exception 'bad_run'; end if;
  if r.finished_at is not null then
    select * into tk from public.pearl_tickets where id = r.ticket_id; w := private.pearl_wallet(v_sid);
    return jsonb_build_object('ok', true, 'result', r.result, 'me', r.me, 'opp', r.opp, 'bal', w.bal,
      'got', case r.result when 'win' then tk.prize when 'draw' then tk.fee else 0 end, 'pts', case r.result when 'win' then 20 when 'draw' then 10 else 5 end);
  end if;
  if r.done_at is null then update public.kw_runs set ans = coalesce(p_ans, '[]'), done_at = now() where id = r.id returning * into r; end if;
  select * into o from public.kw_runs where id = r.opp_run;
  if o.done_at is null and now() < o.started_at + interval '66 seconds' then return jsonb_build_object('wait', true); end if;
  if o.done_at is null then update public.kw_runs set ans = prog, done_at = now() where id = o.id returning * into o; end if;
  a := private.kw_sp_score(r.ans, r.keys, extract(epoch from r.done_at - r.started_at));
  b := private.kw_sp_score(o.ans, o.keys, extract(epoch from o.done_at - o.started_at));
  v_res := case when a[1] > b[1] then 'win' when a[1] < b[1] then 'lose' when a[1] = 0 then 'draw' when a[2] < b[2] then 'win' when a[2] > b[2] then 'lose' else 'draw' end;
  v_inv := case v_res when 'win' then 'lose' when 'lose' then 'win' else 'draw' end;
  perform private.kw_pay(o.id, v_inv, b[1]::int, a[1]::int);
  x := private.kw_pay(r.id, v_res, a[1]::int, b[1]::int);
  return x || jsonb_build_object('ok', true);
end $$;

revoke all on function public.kw_seek(uuid, uuid), public.kw_leave(uuid), public.kw_speed_tick(uuid, uuid, jsonb), public.kw_live_finish(uuid, uuid, jsonb) from public;
grant execute on function public.kw_seek(uuid, uuid), public.kw_leave(uuid), public.kw_speed_tick(uuid, uuid, jsonb), public.kw_live_finish(uuid, uuid, jsonb) to anon, authenticated;
revoke all on function private.kw_live_payload(uuid), private.kw_sp_score(jsonb, int[], numeric) from public;
