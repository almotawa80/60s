-- «تحدَّ ربعك»: tell the challenger (push) when a friend finishes their dare.
-- Additive: one private table + one new function, called by the client after a dare round.
create table if not exists private.dare_push (round uuid primary key, sent_at timestamptz not null default now());

create or replace function public.dare_notify(p_token uuid, p_round uuid)
returns boolean language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_r public.arena_rounds; v_to uuid; v_me int; v_op int; v_nick text; v_t text; v_b text;
begin
  v_sid := private.student_from_token(p_token);
  select * into v_r from public.arena_rounds where id = p_round and student_id = v_sid;
  if not found or v_r.status <> 'done' or v_r.opp->>'dare' is null then return false; end if;
  select student_id into v_to from public.arena_dares where code = v_r.opp->>'dare';
  if v_to is null or v_to = v_sid then return false; end if;
  insert into private.dare_push (round) values (p_round) on conflict do nothing;
  if not found then return false; end if;
  v_me := (v_r.sum->>'me')::int; v_op := (v_r.sum->>'opp')::int; v_nick := private.arena_nick(v_sid);
  if v_r.result = 'win' then v_t := v_nick || ' هزمك ⚔️'; v_b := v_me || ' مقابل ' || v_op || '، تبي تنتقم؟ رد عليه بتحدي.';
  elsif v_r.result = 'draw' then v_t := v_nick || ' تعادل معك 🤝'; v_b := v_me || ' مقابل ' || v_op || '، تحداه مرة ثانية!';
  else v_t := v_nick || ' قبل تحديك وخسر 😎'; v_b := 'غلبته ' || v_op || ' مقابل ' || v_me || '. تحدَّ غيره!'; end if;
  perform private.push_send('{}'::uuid[], array[v_to], v_t, v_b, 'mc-dare', true);
  return true;
end $$;
grant execute on function public.dare_notify(uuid, uuid) to anon, authenticated;
