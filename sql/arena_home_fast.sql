-- APPLIED 2026-12-07 as migration arena_home_fast (warm call 450 ms -> 20 ms).
-- 2026-12-07 robot load test: arena_home was ~90% of all DB time (16.8k calls, mean 1.27 s). The heavy part is the
-- per-subject question count over the whole question bank (~190 ms each call). It is the same for everyone with the same
-- tier + grade, so keep it 10 minutes in a small cache table; the «now playing» number per subject stays live.
create table if not exists private.arena_subj_cache (k text primary key, v jsonb not null, at timestamptz not null default now());

create or replace function private.arena_subjects(p_lv jsonb, p_g int)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_k text := coalesce(p_lv::text, '') || ':' || coalesce(p_g, -1); v jsonb; v_day timestamptz;
begin
  select c.v into v from private.arena_subj_cache c where c.k = v_k and c.at > now() - interval '10 minutes';
  if v is null then
    v_day := date_trunc('day', now() at time zone 'Asia/Kuwait') at time zone 'Asia/Kuwait';
    select coalesce(jsonb_agg(jsonb_build_object('s', x.subj, 'q', x.n, 'played', x.played) order by x.played desc, x.n desc), '[]'::jsonb) into v
      from (select a.subj, count(*) n,
              (select count(distinct r.student_id) from public.arena_rounds r where r.subject = a.subj and r.created_at >= v_day) played
            from private.arena_q a
            where a.level in (select jsonb_array_elements_text(p_lv)) and private.arena_gok(a.grade, p_g)
            group by a.subj having count(*) >= 12) x;
    insert into private.arena_subj_cache(k, v, at) values (v_k, v, now()) on conflict (k) do update set v = excluded.v, at = excluded.at;
  end if;
  return coalesce((select jsonb_agg(e || jsonb_build_object('now', coalesce(n.c, 0)) order by o)
    from jsonb_array_elements(v) with ordinality t(e, o)
    left join (select subject, count(*) c from private.arena_now group by 1) n on n.subject = e->>'s'), '[]'::jsonb);
end $$;
revoke all on function private.arena_subjects(jsonb, int) from public;

CREATE OR REPLACE FUNCTION public.arena_home(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
    'subjects', private.arena_subjects(v_t->'levels', v_g));
end $function$;
