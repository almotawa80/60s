-- beta (Khalid 2026-12-07 «صلح الجميع»): a player who left فيلكا / بوبيان mid-game (app closed, reload, phone died) gets the game back when he opens the app again.
-- Additive: one new rpc. Returns null when nothing to resume. Live games: the same payload kw_seek gives on a match (current state inside st).
-- Bot games: the current board/clocks; his clock kept running while he was away (as agreed 2026-12-06).
create or replace function public.kw_resume(p_token uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; r public.kw_runs; tk public.pearl_tickets; s jsonb; v_left numeric; q jsonb; v_tk jsonb; v_now numeric := extract(epoch from clock_timestamp());
begin
  v_sid := private.student_from_token(p_token);
  select k.* into r from public.kw_runs k join public.pearl_tickets t on t.id = k.ticket_id
    where k.student_id = v_sid and k.finished_at is null and t.status = 'open' and k.kind in ('grid', 'split') and k.started_at > now() - interval '10 minutes'
    order by k.started_at desc limit 1;
  if not found then return null; end if;
  select * into tk from public.pearl_tickets where id = r.ticket_id;
  v_tk := jsonb_build_object('id', tk.id, 'i', tk.isl, 'prize', tk.prize, 'fee', tk.fee);
  if r.live then
    perform private.kw_lstep(case when r.bot ? 'host' then (r.bot->>'host')::uuid else r.id end);
    return private.kw_live_pl(r.id) || jsonb_build_object('tk', v_tk, 'resume', true);
  end if;
  s := r.bot;
  if coalesce((s->>'turn')::int, 0) <> 1 then return null; end if;
  v_left := greatest(0, round((s->'c'->>0)::numeric - greatest(0, v_now - (s->>'ts')::numeric), 1));
  if r.kind = 'grid' then
    if coalesce((s->>'p')::int, -1) >= 0 then q := public.kw_grid_pick(p_token, r.id, (s->>'p')::int); end if;
    return jsonb_build_object('kind', 'grid', 'live', false, 'resume', true, 'tk', v_tk, 'run', r.id, 'top', s->'top', 'first', s->'first',
      'b', s->'b', 'c', jsonb_build_array(v_left, s->'c'->1), 'p', coalesce((s->>'p')::int, -1), 'q', q);
  end if;
  q := private.kw_split_q(r.id);
  return jsonb_build_object('kind', 'split', 'live', false, 'resume', true, 'tk', v_tk, 'run', r.id, 'first', s->'first',
    'c', jsonb_build_array(v_left, s->'c'->1), 'q', q);
end $$;
revoke all on function public.kw_resume(uuid) from public;
grant execute on function public.kw_resume(uuid) to anon, authenticated;
