-- «قريب مني» by level (Khalid card 2026-12-09 «حسب فئة المستوى» + «مثل البحث عن خصم»): ranked against players near your level,
-- widening like matchmaking: ±2 levels, then ±5, then ±15, then everyone, until at least 10 players. Top 3 + 5 above / 5 below the player. Additive; arena_rank2 untouched.
create or replace function public.arena_rank3(p_token uuid, p_period text)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_sid uuid; v_d date; v_from timestamptz; v_out jsonb; v_lv int; v_b0 int; v_b1 int; v_n int;
begin
  v_sid := private.student_from_token(p_token);
  v_d := (now() at time zone 'Asia/Kuwait')::date;
  v_from := case p_period
    when 'month' then date_trunc('month', v_d)::timestamp at time zone 'Asia/Kuwait'
    else v_d::timestamp at time zone 'Asia/Kuwait' end;
  select (private.arena_lvl(coalesce(ap.pts, 0))->>'n')::int into v_lv from public.arena_players ap where ap.student_id = v_sid;
  v_lv := coalesce(v_lv, 1);
  foreach v_n in array array[2, 5, 15] loop
    v_b0 := greatest(1, v_lv - v_n); v_b1 := v_lv + v_n;
    if (select count(*) from (select 1 from public.arena_rounds r left join public.arena_players ap on ap.student_id = r.student_id
      where r.status = 'done' and r.created_at >= v_from group by r.student_id, ap.pts having sum(r.pts) > 0
        and (private.arena_lvl(coalesce(ap.pts, 0))->>'n')::int between v_b0 and v_b1) x) >= 10 then exit; end if;
    v_b0 := null; v_b1 := null;
  end loop;
  with pts as (
    select r.student_id, sum(r.pts)::int pts, max(r.created_at) last
    from public.arena_rounds r left join public.arena_players ap on ap.student_id = r.student_id
    where r.status = 'done' and r.created_at >= v_from
    group by r.student_id, ap.pts having sum(r.pts) > 0
      and (v_b0 is null or (private.arena_lvl(coalesce(ap.pts, 0))->>'n')::int between v_b0 and v_b1)),
  rk as (select p.*, row_number() over (order by p.pts desc, p.last) rnk from pts p),
  mine as (select * from rk where student_id = v_sid)
  select jsonb_build_object(
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', k.rnk, 'pts', k.pts, 'me', k.student_id = v_sid,
        'name', private.arena_nick(k.student_id), 'avatar', s.avatar, 'av', ap.av,
        'ok', (s.class_id is not null and coalesce(s.approved, true)),
        'lvl', (private.arena_lvl(coalesce(ap.pts, 0))->>'n')::int) order by k.rnk)
      from rk k join public.students s on s.id = k.student_id
        left join public.arena_players ap on ap.student_id = k.student_id
      where k.rnk <= 3
         or (exists (select 1 from mine) and k.rnk between (select rnk from mine) - 5 and (select rnk from mine) + 5)
         or (not exists (select 1 from mine) and k.rnk <= 10)), '[]'::jsonb),
    'me', (select jsonb_build_object('rank', m.rnk, 'pts', m.pts,
        'above', (select jsonb_build_object('name', private.arena_nick(a.student_id), 'gap', a.pts - m.pts + 1) from rk a where a.rnk = m.rnk - 1),
        'below', (select jsonb_build_object('name', private.arena_nick(b.student_id), 'gap', m.pts - b.pts) from rk b where b.rnk = m.rnk + 1)) from mine m),
    'total', (select count(*) from rk),
    'band', case when v_b0 is null then null else jsonb_build_array(v_b0, v_b1) end) into v_out;
  return v_out;
end $function$;
grant execute on function public.arena_rank3(uuid, text) to anon, authenticated;
