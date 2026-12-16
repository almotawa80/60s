-- «جولة اليوم»: 5 general questions, the same for every player each Kuwait day.
-- Additive only: one new table + three new functions. Rounds are stored in
-- public.arena_rounds as practice rounds (opp.prac = true → 0 arena points,
-- no effect on arena levels or rankings), tagged with opp.daily = 'YYYY-MM-DD'.

create table if not exists public.daily_sets (
  day date primary key,
  qids uuid[] not null,
  created_at timestamptz not null default now()
);
alter table public.daily_sets enable row level security;
revoke all on public.daily_sets from anon, authenticated;

create index if not exists arena_rounds_daily_idx on public.arena_rounds ((opp->>'daily')) where opp ? 'daily';

-- today's set (creates it on first call of the day)
create or replace function private.daily_set(p_day date)
returns uuid[] language plpgsql security definer set search_path to '' as $$
declare v uuid[]; v_old uuid[];
begin
  select qids into v from public.daily_sets where day = p_day;
  if v is not null then return v; end if;
  select coalesce(array_agg(q), '{}') into v_old from (select unnest(qids) q from public.daily_sets where day > p_day - 90) z;
  select array_agg(id order by ord) into v from (
    (select a.id, 1 ord from private.arena_q a join public.questions q on q.id = a.id
      where a.subj like 'isl:%' and not a.game and a.level = 'easy' and q.image is null
        and jsonb_array_length(q.options) = 4 and coalesce(q.payload->>'kind', '') not in ('order', 'game')
        and not (a.id = any (v_old)) order by random() limit 3)
    union all
    (select a.id, 2 ord from private.arena_q a join public.questions q on q.id = a.id
      where a.subj like 'isl:%' and not a.game and a.level = 'medium' and q.image is null
        and jsonb_array_length(q.options) = 4 and coalesce(q.payload->>'kind', '') not in ('order', 'game')
        and not (a.id = any (v_old)) order by random() limit 2)) z;
  insert into public.daily_sets (day, qids) values (p_day, v) on conflict (day) do nothing;
  select qids into v from public.daily_sets where day = p_day;
  return v;
end $$;

-- status for the world card + result screen
create or replace function public.daily_info(p_token uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_d date; v_out jsonb; v_streak int := 0; v_k date;
begin
  v_sid := private.student_from_token(p_token);
  v_d := (now() at time zone 'Asia/Kuwait')::date;
  -- streak: consecutive days with a daily round, ending today (or yesterday)
  v_k := case when exists (select 1 from public.arena_rounds where student_id = v_sid and opp->>'daily' = v_d::text) then v_d else v_d - 1 end;
  while exists (select 1 from public.arena_rounds where student_id = v_sid and opp->>'daily' = v_k::text) and v_streak < 400 loop
    v_streak := v_streak + 1; v_k := v_k - 1;
  end loop;
  with r as (
    select r.student_id,
           (select count(*) from jsonb_array_elements(r.ans) e where (e->>'ok')::boolean and (e->>'t')::numeric < r.secs)::int ok,
           round((select coalesce(sum((e->>'t')::numeric), 0) from jsonb_array_elements(r.ans) e) + (r.nq - jsonb_array_length(r.ans)) * r.secs)::int t,
           r.nq, r.secs, r.status, r.ans
      from public.arena_rounds r
     where r.opp->>'daily' = v_d::text and r.status in ('done', 'left')
       and (r.student_id = v_sid or not exists (select 1 from public.students s where s.id = r.student_id and s.name like 'روبوت%'))),
  rk as (select r.*, row_number() over (order by r.ok desc, r.t, r.student_id) rnk from r)
  select jsonb_build_object(
    'day', v_d,
    'n', (select count(*) from rk),
    'left', greatest(0, extract(epoch from (((v_d + 1)::timestamp at time zone 'Asia/Kuwait') - now()))::int),
    'streak', v_streak,
    'me', (select jsonb_build_object('ok', k.ok, 'nq', k.nq, 't', k.t, 'rank', k.rnk,
             'dots', (select coalesce(jsonb_agg((e->>'ok')::boolean and (e->>'t')::numeric < k.secs order by i), '[]'::jsonb) from jsonb_array_elements(k.ans) with ordinality z(e, i)))
           from rk k where k.student_id = v_sid),
    'playing', exists (select 1 from public.arena_rounds where student_id = v_sid and opp->>'daily' = v_d::text and status = 'playing')
  ) into v_out;
  return v_out;
end $$;

-- start today's round (one attempt per day)
create or replace function public.daily_start(p_token uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_d date; v_q uuid[]; v_nq int; v_secs int := 15; v_opp jsonb; v_perms jsonb; v_id uuid; v_pts int; v_lvl int;
begin
  v_sid := private.student_from_token(p_token);
  v_d := (now() at time zone 'Asia/Kuwait')::date;
  perform pg_advisory_xact_lock(hashtext('daily' || v_sid::text));
  if exists (select 1 from public.arena_rounds where student_id = v_sid and opp->>'daily' = v_d::text) then
    update public.arena_rounds set status = 'left' where student_id = v_sid and opp->>'daily' = v_d::text and status = 'playing';
    return jsonb_build_object('done', true);
  end if;
  v_q := private.daily_set(v_d); v_nq := coalesce(array_length(v_q, 1), 0);
  if v_nq < 3 then raise exception 'no_questions'; end if;
  insert into public.arena_players (student_id) values (v_sid) on conflict do nothing;
  update public.arena_rounds set status = 'left' where student_id = v_sid and status = 'playing';
  select pts into v_pts from public.arena_players where student_id = v_sid;
  v_lvl := (private.arena_lvl(coalesce(v_pts, 0))->>'n')::int;
  v_opp := jsonb_build_object('daily', v_d::text, 'prac', true, 'name', 'جولة اليوم', 'lvl', v_lvl, 'emo', '[]'::jsonb, 'ans', '[]'::jsonb);
  select jsonb_agg((select jsonb_agg(k order by random()) from generate_series(0, 3) k where g = g)) into v_perms from generate_series(1, v_nq) g;
  insert into public.arena_rounds (student_id, subject, lvl, nq, secs, qids, perms, opp, served_at)
    values (v_sid, 'daily', v_lvl, v_nq, v_secs, v_q, v_perms, v_opp, now() + interval '6 seconds') returning id into v_id;
  return jsonb_build_object('round', v_id, 'subject', 'daily', 'lvl', v_lvl, 'nq', v_nq, 'secs', v_secs, 'opp', v_opp, 'question', private.arena_qjson(v_id, 0));
end $$;

revoke all on function private.daily_set(date) from public, anon, authenticated;
grant execute on function public.daily_info(uuid) to anon, authenticated;
grant execute on function public.daily_start(uuid) to anon, authenticated;
