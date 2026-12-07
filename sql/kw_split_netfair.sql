-- 2026-12-07 (Khalid: بوبيان answer feedback takes seconds on a weak net): the player's clock counted network time too.
-- Client now sends its own elapsed seconds (p_el); server trusts it only within 3s of its own measure. Beta-only function.
create or replace function public.kw_split_answer(p_token uuid, p_run uuid, p_a integer, p_el numeric default null)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_sid uuid; r public.kw_runs; s jsonb; v_el numeric; v_left numeric; v_ok boolean := false; v_key int; bt jsonb; mv jsonb; q jsonb; v_end jsonb; v_now numeric := extract(epoch from clock_timestamp());
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and kind = 'split' for update;
  if not found or r.finished_at is not null then raise exception 'bad_run'; end if;
  s := r.bot;
  if (s->>'turn')::int <> 1 then raise exception 'not_your_turn'; end if;
  v_el := greatest(0, v_now - (s->>'ts')::numeric);
  if p_el is not null and p_el >= 0 then v_el := least(v_el, greatest(p_el, v_el - 3)); end if;
  v_left := (s->'c'->>0)::numeric - v_el;
  v_key := (s->>'k')::int;
  if v_left <= 0.3 or p_a < 0 then v_left := 0;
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
end $function$;
drop function if exists public.kw_split_answer(uuid, uuid, integer);
grant execute on function public.kw_split_answer(uuid, uuid, integer, numeric) to anon, authenticated;
