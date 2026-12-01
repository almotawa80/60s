-- Boss round «الزعيم» (Khalid card «إيه، سوها» 2026-12-01): after all islands of a world, 5 escalating questions vs the host, 4/5 wins, once a day, +100 and a gold stamp.
create or replace function public.arena_boss_start(p_token uuid, p_w text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_n int; v_pts int; v_qids uuid[] := '{}'; v_recent uuid[]; v_gr int; v_lvl int; v_id uuid; v_opp jsonb; v_perms jsonb; v_day timestamptz;
        v_lv text[] := array['easy','medium','medium','hard','hard']; v_q uuid; v_secs int := 20; v_subj text;
begin
  v_sid := private.student_from_token(p_token);
  if p_w is null or p_w !~ '^[a-z]+$' or p_w in ('isl','cur') then raise exception 'no_boss'; end if;
  v_subj := p_w || ':boss';
  insert into public.arena_players (student_id) values (v_sid) on conflict do nothing;
  select count(distinct subj) into v_n from private.arena_q where subj like p_w || ':%';
  select coalesce(sum(pts), 0) into v_pts from public.arena_rounds where student_id = v_sid and status = 'done' and subject like p_w || ':%';
  if v_n = 0 or v_pts < v_n * 300 then raise exception 'boss_locked'; end if;
  v_day := date_trunc('day', now() at time zone 'Asia/Kuwait') at time zone 'Asia/Kuwait';
  if exists (select 1 from public.arena_rounds where student_id = v_sid and subject = v_subj and created_at >= v_day) then raise exception 'boss_today'; end if;
  update public.arena_rounds set status = 'left' where student_id = v_sid and status = 'playing';
  v_gr := private.arena_grade(v_sid);
  v_lvl := (private.arena_lvl((select pts from public.arena_players where student_id = v_sid))->>'n')::int;
  select coalesce(array_agg(q), '{}') into v_recent from (select unnest(qids) q from public.arena_rounds where student_id = v_sid and created_at > now() - interval '14 days') y;
  for i in 1..5 loop
    select a.id into v_q from private.arena_q a
     where a.subj like p_w || ':%' and a.subj <> v_subj and not a.game and private.arena_gok(a.grade, v_gr) and not (a.id = any (v_qids))
     order by (a.level = v_lv[i]) desc, (a.id = any (v_recent)), random() limit 1;
    if v_q is null then raise exception 'no_questions'; end if;
    v_qids := v_qids || v_q;
  end loop;
  v_opp := jsonb_build_object('bot', true, 'boss', true, 'name', 'الزعيم', 'av', 'bot', 'lvl', v_lvl, 'prac', false, 'emo', '[]'::jsonb,
    'ans', (select jsonb_agg(jsonb_build_object('ok', random() < 0.8, 't', round((4 + random() * (v_secs - 9))::numeric, 1))) from generate_series(1, 5)));
  select jsonb_agg((select jsonb_agg(k order by random()) from generate_series(0, 3) k where g = g)) into v_perms from generate_series(1, 5) g;
  insert into public.arena_rounds (student_id, subject, lvl, nq, secs, qids, perms, opp, served_at)
    values (v_sid, v_subj, v_lvl, 5, v_secs, v_qids, v_perms, v_opp, now() + interval '6 seconds') returning id into v_id;
  return jsonb_build_object('round', v_id, 'subject', v_subj, 'lvl', v_lvl, 'nq', 5, 'secs', v_secs, 'opp', v_opp, 'boss', true, 'question', private.arena_qjson(v_id, 0));
end $$;
revoke all on function public.arena_boss_start(uuid, text) from public;
grant execute on function public.arena_boss_start(uuid, text) to anon, authenticated;

-- finish: boss result = 4 of 5, +100 on a win, no daily-cap cut
do $$ declare d text; begin
  d := pg_get_functiondef('private.arena_finish(uuid,int)'::regprocedure);
  d := replace(d, 'if coalesce((v_r.opp->>''prac'')::boolean, false) then v_tot := 0; end if;',
    'if coalesce((v_r.opp->>''prac'')::boolean, false) then v_tot := 0; end if;
  if v_r.subject like ''%:boss'' then v_res := case when v_me >= 4 then ''win'' else ''lose'' end; v_bonus := case when v_res = ''win'' then 100 else 0 end; v_tot := v_me * 10 + v_speed + v_bonus; end if;');
  if d not like '%:boss%' then raise exception 'finish patch failed'; end if;
  execute d;
  -- home: per world {won, today}
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  d := replace(d, '''grade'', private.arena_grade(v_sid),',
    '''grade'', private.arena_grade(v_sid), ''boss'', coalesce((select jsonb_object_agg(z.w, jsonb_build_object(''won'', z.won, ''today'', z.today)) from (select split_part(r.subject, '':'', 1) w, bool_or(r.result = ''win'') won, bool_or(r.created_at >= v_day) today from public.arena_rounds r where r.student_id = v_sid and r.subject like ''%:boss'' group by 1) z), ''{}''::jsonb),');
  if d not like '%:boss%' then raise exception 'home patch failed'; end if;
  execute d;
end $$;
