-- v1200 hotfix (Khalid: the challenge tab would not open, «الريح هدّت»): arena_home took ~2.7s and hit the statement timeout.
-- The subject list called private.arena_grade() once per question row (thousands since all grades were opened). Now it is computed once.
create or replace function public.arena_home(p_token uuid)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_sid uuid; v_p public.arena_players; v_l jsonb; v_t jsonb; v_day timestamptz; v_g int;
begin
  v_sid := private.student_from_token(p_token);
  select * into v_p from public.arena_players where student_id = v_sid;
  v_l := private.arena_lvl(coalesce(v_p.pts, 0));
  v_t := private.arena_tier((v_l->>'n')::int);
  v_day := date_trunc('day', now() at time zone 'Asia/Kuwait') at time zone 'Asia/Kuwait';
  v_g := private.arena_grade(v_sid);
  return jsonb_build_object(
    'pts', coalesce(v_p.pts, 0), 'lvl', v_l, 'tier', v_t - 'levels',
    'wins', coalesce(v_p.wins, 0), 'games', coalesce(v_p.games, 0),
    'nick', private.arena_nick(v_sid), 'kpts', private.arena_kpts(v_sid), 'iprog', private.arena_isl_prog(v_sid), 'kwc', private.arena_kw_cur(v_sid), 'wpts', coalesce((select jsonb_object_agg(z.w, z.p) from (select split_part(r.subject, ':', 1) w, coalesce(sum(r.pts), 0) p from public.arena_rounds r where r.student_id = v_sid and r.status = 'done' and r.subject like '%:%' group by 1) z), '{}'::jsonb), 'grade', v_g, 'boss', coalesce((select jsonb_object_agg(z.w, jsonb_build_object('won', z.won, 'today', z.today)) from (select split_part(r.subject, ':', 1) w, bool_or(r.result = 'win') won, bool_or(r.created_at >= v_day) today from public.arena_rounds r where r.student_id = v_sid and r.subject like '%:boss' group by 1) z), '{}'::jsonb),
    'avatar', (select avatar from public.students where id = v_sid),
    'av', v_p.av, 'setup', (v_p.av is null),
    'today', (select count(*) from public.arena_rounds where student_id = v_sid and status = 'done' and created_at >= v_day and not coalesce((opp->>'prac')::boolean, false)),
    'players_today', (select count(distinct student_id) from public.arena_rounds where created_at >= v_day),
    'now', (select count(*) from private.arena_now),
    'subjects', coalesce((select jsonb_agg(jsonb_build_object('s', x.subj, 'q', x.n, 'played', x.played, 'now', (select count(*) from private.arena_now n where n.subject = x.subj)) order by x.played desc, x.n desc)
      from (select a.subj, count(*) n,
              (select count(distinct r.student_id) from public.arena_rounds r where r.subject = a.subj and r.created_at >= v_day) played
            from private.arena_q a
            where a.level in (select jsonb_array_elements_text(v_t->'levels')) and private.arena_gok(a.grade, v_g)
            group by a.subj having count(*) >= 12) x), '[]'::jsonb));
end $function$;
