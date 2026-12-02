-- v1015 daily open time (Khalid 2026-12-02): a challenge day runs from open_at to open_at next day (e.g. 18:00 → 17:59).
alter table public.competitions add column if not exists open_at time;

create or replace function private.comp_day(p_open time) returns date language sql stable as $$
  select ((now() at time zone 'Asia/Kuwait') - coalesce(p_open, '00:00'::time)::interval)::date $$;

create or replace function private.phase_on(p_start date, p_points_end date, p_end date, p_day date) returns text language sql immutable as $$
  select case when p_start is null then 'none' when p_day < p_start then 'upcoming' when p_day <= p_points_end then 'points' when p_day <= p_end then 'knockout' else 'finished' end $$;

do $$
declare d text;
begin
  -- start_attempt: phase + play_date follow the challenge day
  d := pg_get_functiondef('public.start_attempt(uuid,text)'::regprocedure);
  d := replace(d, 'private.phase_of(v_c.start_date, v_c.points_end_date, v_c.end_date)', 'private.phase_on(v_c.start_date, v_c.points_end_date, v_c.end_date, private.comp_day(v_c.open_at))');
  d := replace(d, 'private.today_kw()', 'private.comp_day(v_c.open_at)');
  execute d;
  -- student_home
  d := pg_get_functiondef('public.student_home(uuid)'::regprocedure);
  d := replace(d, 'private.phase_of(v_c.start_date, v_c.points_end_date, v_c.end_date)', 'private.phase_on(v_c.start_date, v_c.points_end_date, v_c.end_date, private.comp_day(v_c.open_at))');
  d := replace(d, 'private.today_kw()', 'private.comp_day(v_c.open_at)');
  d := replace(d, '''prizes'', v_c.prizes)', '''prizes'', v_c.prizes, ''open_at'', v_c.open_at)');
  execute d;
  -- standings: played_today on the challenge day
  d := pg_get_functiondef('private.standings(uuid,uuid,uuid)'::regprocedure);
  d := replace(d, 'fa.play_date = private.today_kw()', 'fa.play_date = private.comp_day((select c9.open_at from public.competitions c9 where c9.id = p_comp))');
  execute d;
end $$;
