-- v653 (Khalid approved plan 2026-11-29): arena rankings = week (default) / month / all, filter Kuwait or my district,
-- ✓ for students in an approved class, my row + how far the one above me is.
alter table public.students add column if not exists district text;

create or replace function private.stu_district(p_sid uuid) returns text language sql stable security definer set search_path to '' as $$
  select coalesce(nullif(s.district, ''), nullif(t.settings->>'district', ''))
  from public.students s left join public.classes c on c.id = s.class_id left join public.teachers t on t.id = c.teacher_id
  where s.id = p_sid
$$;

create or replace function public.arena_rank2(p_token uuid, p_period text, p_area text default 'kw') returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_d date; v_from timestamptz; v_dist text; v_out jsonb;
begin
  v_sid := private.student_from_token(p_token);
  v_d := (now() at time zone 'Asia/Kuwait')::date;
  v_from := case p_period
    when 'week' then (v_d - extract(dow from v_d)::int)::timestamp at time zone 'Asia/Kuwait'
    when 'month' then date_trunc('month', v_d)::timestamp at time zone 'Asia/Kuwait'
    when 'day' then v_d::timestamp at time zone 'Asia/Kuwait'
    else null end;
  v_dist := private.stu_district(v_sid);
  with pts as (
    select r.student_id, sum(r.pts)::int pts, max(r.created_at) last
    from public.arena_rounds r
    where r.status = 'done' and (v_from is null or r.created_at >= v_from)
      and (p_area <> 'mine' or (v_dist is not null and private.stu_district(r.student_id) = v_dist))
    group by r.student_id having sum(r.pts) > 0),
  rk as (select p.*, row_number() over (order by p.pts desc, p.last) rnk from pts p),
  mine as (select * from rk where student_id = v_sid)
  select jsonb_build_object(
    'district', v_dist,
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', k.rnk, 'pts', k.pts, 'me', k.student_id = v_sid,
        'name', private.arena_nick(k.student_id), 'avatar', s.avatar, 'av', ap.av,
        'ok', (s.class_id is not null and coalesce(s.approved, true)),
        'lvl', (private.arena_lvl(coalesce(ap.pts, 0))->>'n')::int) order by k.rnk)
      from rk k join public.students s on s.id = k.student_id
        left join public.arena_players ap on ap.student_id = k.student_id
      where k.rnk <= 20), '[]'::jsonb),
    'me', (select jsonb_build_object('rank', m.rnk, 'pts', m.pts,
        'above', (select jsonb_build_object('name', private.arena_nick(a.student_id), 'gap', a.pts - m.pts + 1) from rk a where a.rnk = m.rnk - 1)) from mine m),
    'total', (select count(*) from rk)) into v_out;
  return v_out;
end $$;
grant execute on function public.arena_rank2(uuid, text, text) to anon, authenticated;
