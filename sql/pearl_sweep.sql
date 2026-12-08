-- beta 2026-12-07 (Khalid «اي نعم سوى»): a grid/split challenge (or one that never got a run) that the player never answered and left open
-- for 5+ minutes (app froze, crashed or was closed) gives the entry fee back. Speed is left out: its answers reach the server only at the end.
update public.pearl_tickets set status = 'refunded', settled_at = now() where id in ('80c96d53-b1d8-4afc-b553-3c9b376f8c9e', 'aab6298e-18ca-44fb-b500-2e525d34264e') and status = 'open'; -- refunded by hand already

create or replace function private.pearl_sweep(p_sid uuid) returns int language plpgsql security definer set search_path to '' as $$
declare t record; v_sum int := 0; w public.pearl_wallets;
begin
  for t in select pt.id, pt.fee, r.id rid from public.pearl_tickets pt left join public.kw_runs r on r.ticket_id = pt.id
    where pt.student_id = p_sid and pt.status = 'open' and pt.created_at < now() - interval '5 minutes'
      and (r.id is null or (r.finished_at is null and r.kind in ('grid', 'split') and jsonb_array_length(coalesce(r.ans, '[]'::jsonb)) = 0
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

CREATE OR REPLACE FUNCTION public.pearl_home(p_token uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_sid uuid; w public.pearl_wallets; c jsonb := private.pearl_cfg(); v_next timestamptz; v_ref int;
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then raise exception 'bad_token'; end if;
  v_ref := private.pearl_sweep(v_sid);
  w := private.pearl_wallet(v_sid);
  v_next := w.last_shell + make_interval(hours => (c->>'shell_h')::int);
  return jsonb_build_object('bal', w.bal, 'shell', c->'shell',
    'ready', (w.last_shell is null or now() >= v_next),
    'next', case when w.last_shell is null or now() >= v_next then null else v_next end, 'now', now(), 'refund', v_ref);
end $function$;
