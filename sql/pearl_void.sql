-- additive (2026-12-10, Khalid «ابدأ» on proposal 1): refund a Kuwait-island ticket at once when its round never started
-- (start RPC failed). No refund once a run exists or a live match was made; then pearl_sweep rules apply as before.
create or replace function public.pearl_void(p_token uuid, p_ticket uuid)
returns int language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; tk public.pearl_tickets; w public.pearl_wallets;
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid for update;
  if not found or tk.status <> 'open' then return 0; end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then return 0; end if;
  if exists (select 1 from public.kw_queue where ticket_id = p_ticket and run_id is not null) then return 0; end if;
  delete from public.kw_queue where ticket_id = p_ticket;
  update public.pearl_tickets set status = 'refunded', settled_at = now() where id = p_ticket;
  update public.pearl_wallets set bal = bal + tk.fee where student_id = v_sid returning * into w;
  insert into public.pearl_log(student_id, delta, bal, reason, ref) values (v_sid, tk.fee, w.bal, 'refund_failed_start', p_ticket);
  return tk.fee;
end $$;
revoke all on function public.pearl_void(uuid, uuid) from public;
grant execute on function public.pearl_void(uuid, uuid) to anon, authenticated;
