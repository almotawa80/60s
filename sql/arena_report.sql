-- تقريري (curricula screen): questions answered + correct per subject for the last day / 7 days / 30 days.
-- p_days = 1 means since midnight Kuwait time; 7 and 30 are rolling windows. Returns [{s, n, ok}] (s = subject name).
create or replace function public.arena_report(p_token uuid, p_days int default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_sid uuid; v_from timestamptz;
begin
  v_sid := private.student_from_token(p_token);
  v_from := case when p_days <= 1 then date_trunc('day', now() at time zone 'Asia/Kuwait') at time zone 'Asia/Kuwait'
                 else now() - make_interval(days => least(greatest(p_days, 1), 90)) end;
  return coalesce((
    select jsonb_agg(jsonb_build_object('s', s, 'n', n, 'ok', ok) order by n desc) from (
      select r.subject as s,
             sum(jsonb_array_length(r.ans))::int as n,
             sum((select count(*) from jsonb_array_elements(r.ans) e where (e->>'ok')::boolean))::int as ok
        from public.arena_rounds r
       where r.student_id = v_sid and r.created_at >= v_from and jsonb_array_length(r.ans) > 0
       group by r.subject) z), '[]'::jsonb);
end $$;
revoke all on function public.arena_report(uuid, int) from public;
grant execute on function public.arena_report(uuid, int) to anon, authenticated;
