-- «أبطال الأسبوع» (Khalid «تمام» 2026-11-30): top 3 of LAST week (Sunday to Saturday, Kuwait time)
-- in my district (p_area 'mine') or all Kuwait ('kw'). Computed on the fly, no cron.
create or replace function public.arena_champs(p_token uuid, p_area text default 'mine')
returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare v_sid uuid; v_d date; v_to date; v_from date; v_dist text; v_out jsonb;
begin
  v_sid := private.student_from_token(p_token);
  v_d := (now() at time zone 'Asia/Kuwait')::date;
  v_to := v_d - extract(dow from v_d)::int; v_from := v_to - 7;
  v_dist := private.stu_district(v_sid);
  if p_area = 'mine' and v_dist is null then p_area := 'kw'; end if;
  with pts as (
    select r.student_id, sum(r.pts)::int pts, max(r.created_at) last
      from public.arena_rounds r
     where r.status = 'done' and r.created_at >= v_from::timestamp at time zone 'Asia/Kuwait' and r.created_at < v_to::timestamp at time zone 'Asia/Kuwait'
       and (p_area <> 'mine' or private.stu_district(r.student_id) = v_dist)
     group by r.student_id having sum(r.pts) > 0),
  rk as (select p.*, row_number() over (order by p.pts desc, p.last) rnk from pts p)
  select jsonb_build_object('area', p_area, 'district', case when p_area = 'mine' then v_dist end, 'week', v_from,
    'rows', coalesce((select jsonb_agg(jsonb_build_object('rank', k.rnk, 'pts', k.pts, 'me', k.student_id = v_sid,
        'name', private.arena_nick(k.student_id), 'avatar', s.avatar, 'av', ap.av, 'gender', s.gender,
        'lvl', (private.arena_lvl(coalesce(ap.pts, 0))->>'n')::int) order by k.rnk)
      from rk k join public.students s on s.id = k.student_id left join public.arena_players ap on ap.student_id = k.student_id
     where k.rnk <= 3), '[]'::jsonb)) into v_out;
  return v_out;
end $$;
grant execute on function public.arena_champs(uuid, text) to anon, authenticated;
