-- v678 (Khalid «كلها» 2026-11-29): admin page «التحدي العام»: now, today, who tried and left, return, split, islands, alerts, top 10.
create or replace function public.admin_arena() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare d0 timestamptz := date_trunc('day', now() at time zone 'Asia/Kuwait') at time zone 'Asia/Kuwait';
        w0 timestamptz := (date_trunc('day', now() at time zone 'Asia/Kuwait') - make_interval(days => extract(dow from now() at time zone 'Asia/Kuwait')::int)) at time zone 'Asia/Kuwait';
        r jsonb;
begin
  if not exists (select 1 from private.admins where user_id = auth.uid()) then raise exception 'not_admin'; end if;
  with rd as (
    select r.*, (r.created_at at time zone 'Asia/Kuwait')::date dd from public.arena_rounds r
     where not coalesce((r.opp->>'prac')::boolean, false) and r.status in ('done', 'playing', 'left')
  ), solo as (select s.* from public.students s where s.class_id is null and s.deleted_at is null),
  pl as (select student_id, min(dd) f, max(created_at) last, count(*) n, count(distinct dd) days from rd where status = 'done' group by 1),
  ret as (
    select count(*) filter (where f <= (now() at time zone 'Asia/Kuwait')::date - 1) b1,
           count(*) filter (where f <= (now() at time zone 'Asia/Kuwait')::date - 1 and exists (select 1 from rd x where x.student_id = pl.student_id and x.dd = pl.f + 1 and x.status = 'done')) r1,
           count(*) filter (where f <= (now() at time zone 'Asia/Kuwait')::date - 7) b7,
           count(*) filter (where f <= (now() at time zone 'Asia/Kuwait')::date - 7 and exists (select 1 from rd x where x.student_id = pl.student_id and x.dd >= pl.f + 7 and x.status = 'done')) r7
      from pl)
  select jsonb_build_object(
    'now', jsonb_build_object('here', (select count(distinct student_id) from private.arena_now),
                              'playing', (select count(*) from public.arena_rounds where status = 'playing' and served_at > now() - interval '45 seconds')),
    'today', jsonb_build_object(
      'new_solo', (select count(*) from solo where created_at >= d0),
      'players', (select count(distinct student_id) from rd where created_at >= d0 and status = 'done'),
      'rounds', (select count(*) from rd where created_at >= d0 and status = 'done'),
      'live', (select count(*) from rd where created_at >= d0 and status = 'done' and live),
      'rec', (select count(*) from rd where created_at >= d0 and status = 'done' and not live and opp_round is not null),
      'bot', (select count(*) from rd where created_at >= d0 and status = 'done' and not live and opp_round is null),
      'left', (select count(*) from rd where created_at >= d0 and status = 'left')),
    'total', jsonb_build_object('solo', (select count(*) from solo), 'players', (select count(*) from pl), 'rounds', (select coalesce(sum(n), 0) from pl)),
    'drop', jsonb_build_object(
      'never', (select count(*) from solo s where not exists (select 1 from pl where pl.student_id = s.id)),
      'one', (select count(*) from pl where n = 1 and last < now() - interval '1 day'),
      'gone3', (select count(*) from pl where n > 1 and last < now() - interval '3 days')),
    'ret', (select jsonb_build_object('b1', b1, 'r1', r1, 'b7', b7, 'r7', r7) from ret),
    'grade', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(private.arena_grade(student_id)::text, '?') k, count(*) n from pl group by 1) z),
    'district', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(s.district, case when s.class_id is not null then 'صف' else '?' end) k, count(*) n from pl join public.students s on s.id = pl.student_id group by 1) z),
    'gender', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(s.gender, '?') k, count(*) n from pl join public.students s on s.id = pl.student_id group by 1) z),
    'kind', jsonb_build_object('solo', (select count(*) from pl join public.students s on s.id = pl.student_id where s.class_id is null),
                               'cls', (select count(*) from pl join public.students s on s.id = pl.student_id where s.class_id is not null)),
    'subj', (select coalesce(jsonb_agg(jsonb_build_object('s', subject, 'n', n, 'ok', ok, 'q', q) order by n desc), '[]') from (
        select subject, count(distinct id) n,
               count(*) filter (where (e->>'ok')::boolean) ok, count(e) q
          from rd left join lateral jsonb_array_elements(coalesce(rd.ans, '[]'::jsonb)) e on true
         where rd.status = 'done' and rd.created_at >= now() - interval '7 days' group by 1) z),
    'alerts', jsonb_build_object(
      'not_kw', (select count(*) from private.solo_log where not ok and at > now() - interval '7 days'),
      'tries', (select count(*) from private.solo_log where at > now() - interval '7 days'),
      'dev_limit', (select count(*) from (select device from solo where created_at > now() - interval '1 day' and device is not null group by 1 having count(*) >= 3) z)),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('nick', private.arena_nick(student_id), 'pts', p, 'n', n, 'g', private.arena_grade(student_id),
                 'solo', (select class_id is null from public.students where id = student_id)) order by p desc), '[]') from (
        select student_id, sum(pts) p, count(*) n from rd where status = 'done' and created_at >= w0 group by 1 order by 2 desc limit 10) z)
  ) into r;
  return r;
end $$;
revoke all on function public.admin_arena() from public, anon;
grant execute on function public.admin_arena() to authenticated;
