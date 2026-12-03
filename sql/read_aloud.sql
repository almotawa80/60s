-- Read-aloud for young kids (Khalid 2026-12-03): the question is read aloud first and the timer starts after reading.
-- The client calls attempt_ready once per question when the reading ends; the server then restarts that question's clock.
-- Only for questions of primary grades 1-3 curricula, once per question, and only within 45 s of serving it.
alter table public.attempt_questions add column if not exists ready_at timestamptz;
create or replace function public.attempt_ready(p_token uuid, p_attempt uuid, p_position int)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_a public.attempts; v_aq public.attempt_questions; v_g int;
begin
  v_sid := private.student_from_token(p_token);
  select * into v_a from public.attempts where id = p_attempt and student_id = v_sid;
  if not found then raise exception 'not_found'; end if;
  select * into v_aq from public.attempt_questions where attempt_id = p_attempt and position = p_position for update;
  if not found or v_aq.answered_at is not null or v_aq.ready_at is not null or v_aq.served_at is null
     or now() - v_aq.served_at > interval '45 seconds' then
    return jsonb_build_object('ok', false);
  end if;
  select c.grade into v_g from public.questions q join public.curricula c on c.id = q.curriculum_id where q.id = v_aq.question_id;
  if v_g is null or v_g > 3 then return jsonb_build_object('ok', false); end if;
  update public.attempt_questions set served_at = now(), ready_at = now() where id = v_aq.id;
  return jsonb_build_object('ok', true, 'seconds_left', v_a.secs);
end $$;
revoke all on function public.attempt_ready(uuid, uuid, int) from public;
grant execute on function public.attempt_ready(uuid, uuid, int) to anon, authenticated;

-- v1141: island rounds (arena) too: arena_ready restarts served_at once per position for grade 1-3 questions
alter table public.arena_rounds add column if not exists ready_pos int;
-- function public.arena_ready(p_token uuid, p_round uuid, p_pos int) applied as migration arena_read_aloud
