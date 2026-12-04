-- v1191 (Khalid 2026-12-04): «صفي» is for study only; the curricula challenge goes by level 1-60.
-- 1) solo players start at level 1 (class students keep their class-grade floor, Khalid agreed)
create or replace function private.arena_floor(p_sid uuid) returns integer
language sql stable security definer set search_path to '' as $f$
  select greatest(1, (coalesce(case when s.class_id is not null then coalesce(c.grade, private.grade_of_name(c.name)) end, 1) - 1) * 5 + 1)
  from public.students s left join public.classes c on c.id = s.class_id where s.id = p_sid
$f$;

-- 2) live match in a curricula subject: only opponents within 5 levels; questions from the lower level; both rounds move the level
create or replace function public.arena_seek(p_token uuid, p_subject text)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_sid uuid; v_pts int; v_lvl int; v_t jsonb; v_nq int; v_secs int; v_levels text[]; v_rid uuid; v_q public.arena_queue;
        v_qids uuid[]; v_a uuid; v_b uuid; v_olvl int; v_perms jsonb; v_recent uuid[]; v_subj text; v_gr int;
        v_cur boolean; v_sk int; v_osk int; v_sq jsonb;
begin
  v_sid := private.student_from_token(p_token);
  insert into public.arena_players (student_id) values (v_sid) on conflict do nothing;
  perform pg_advisory_xact_lock(hashtext('arena_queue'));
  delete from public.arena_queue where beat < now() - interval '2 minutes';
  select round into v_rid from public.arena_queue where student_id = v_sid;
  if v_rid is not null then
    delete from public.arena_queue where student_id = v_sid;
    if exists (select 1 from public.arena_rounds where id = v_rid and status = 'playing') then return private.arena_payload(v_rid); end if;
  end if;
  select pts into v_pts from public.arena_players where student_id = v_sid;
  v_lvl := (private.arena_lvl(v_pts)->>'n')::int; v_subj := private.arena_rsubj(v_sid, p_subject); v_t := private.arena_tier2(v_sid, v_subj, v_lvl);
  v_nq := (v_t->>'nq')::int; v_secs := (v_t->>'secs')::int;
  select array_agg(x) into v_levels from jsonb_array_elements_text(v_t->'levels') x;
  v_cur := v_subj is not null and v_subj not in ('*', 'isl:mix', 'عامة') and v_subj !~ '^[a-z]+:[a-z]+$'
           and private.arena_skill_q(v_subj, 1) is not null;
  if v_cur then v_sk := private.arena_skill_get(v_sid, v_subj); end if;
  select * into v_q from public.arena_queue q
   where q.student_id <> v_sid and q.subject = v_subj and q.nq = v_nq and q.round is null and q.beat > now() - interval '5 seconds'
     and (not v_cur or abs(coalesce((select k.lv from private.arena_skill k where k.student_id = q.student_id and k.subj = v_subj), private.arena_floor(q.student_id)) - v_sk) <= 5)
   order by q.since limit 1;
  if found then
    select coalesce(array_agg(q), '{}') into v_recent from (
      select unnest(qids) q from (select qids from public.arena_rounds where student_id in (v_sid, v_q.student_id) and created_at > now() - interval '30 days') z) y;
    v_gr := least(private.arena_grade(v_sid), private.arena_grade(v_q.student_id));
    if v_cur then
      v_osk := private.arena_skill_get(v_q.student_id, v_subj); v_sq := private.arena_skill_q(v_subj, least(v_sk, v_osk));
      v_gr := (v_sq->>'g')::int; select array_agg(x) into v_levels from jsonb_array_elements_text(v_sq->'l') x;
    end if;
    select array_agg(id) into v_qids from (
      select id from private.arena_pick(v_subj, v_levels, v_recent, v_nq, v_secs, v_gr) id) z;
    if coalesce(array_length(v_qids, 1), 0) < v_nq then
      select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, (select coalesce(array_agg(q7), '{}') from (select unnest(qids) q7 from public.arena_rounds where student_id in (v_sid, v_q.student_id) and created_at > now() - interval '7 days') y7), v_nq, v_secs, v_gr) id) z;
      if coalesce(array_length(v_qids, 1), 0) < v_nq then select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, '{}'::uuid[], v_nq, v_secs, v_gr) id) z; end if;
    end if;
  end if;
  if v_q.student_id is not null and coalesce(array_length(v_qids, 1), 0) = v_nq then
    update public.arena_rounds set status = 'left' where student_id in (v_sid, v_q.student_id) and status = 'playing';
    v_olvl := (private.arena_lvl((select pts from public.arena_players where student_id = v_q.student_id))->>'n')::int;
    select jsonb_agg((select jsonb_agg(k order by random()) from generate_series(0, 3) k where g = g)) into v_perms from generate_series(1, v_nq) g;
    insert into public.arena_rounds (student_id, subject, lvl, nq, secs, qids, perms, opp, served_at, live, skill)
      values (v_sid, v_subj, v_lvl, v_nq, v_secs, v_qids, v_perms, jsonb_build_object('live', true, 'name', private.arena_nick(v_q.student_id),
        'avatar', (select avatar from public.students where id = v_q.student_id), 'av', (select av from public.arena_players where student_id = v_q.student_id), 'lvl', coalesce(v_olvl, 1)),
        now() + interval '10 seconds', true, v_sk) returning id into v_a;
    select jsonb_agg((select jsonb_agg(k order by random()) from generate_series(0, 3) k where g = g)) into v_perms from generate_series(1, v_nq) g;
    insert into public.arena_rounds (student_id, subject, lvl, nq, secs, qids, perms, opp, served_at, live, opp_round, skill)
      values (v_q.student_id, v_subj, coalesce(v_olvl, 1), v_nq, v_secs, v_qids, v_perms, jsonb_build_object('live', true, 'name', private.arena_nick(v_sid),
        'avatar', (select avatar from public.students where id = v_sid), 'av', (select av from public.arena_players where student_id = v_sid), 'lvl', v_lvl),
        now() + interval '10 seconds', true, v_a, v_osk) returning id into v_b;
    update public.arena_rounds set opp_round = v_b where id = v_a;
    update public.arena_queue set round = v_b, beat = now() where student_id = v_q.student_id;
    delete from public.arena_queue where student_id = v_sid;
    return private.arena_payload(v_a);
  end if;
  insert into public.arena_queue (student_id, subject, nq, lvl) values (v_sid, v_subj, v_nq, v_lvl)
    on conflict (student_id) do update set subject = excluded.subject, nq = excluded.nq, lvl = excluded.lvl, beat = now(), round = null,
      since = case when public.arena_queue.subject = excluded.subject then public.arena_queue.since else now() end;
  return null;
end $function$;
