-- Arena: never-seen questions first; every other round (50%) brings back one question the player got wrong 5-30 days ago.
do $m$ declare d text; n int; begin
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure);
  if position('v_wrong' in d) > 0 then return; end if;
  d := replace(d, 'v_ord int[];', 'v_ord int[]; v_wrong uuid;');
  n := length(d);
  d := replace(d, $a$from public.arena_rounds where student_id = v_sid and created_at > now() - interval '30 days') z) y;$a$,
                  $a$from public.arena_rounds where student_id = v_sid) z) y;$a$);
  if length(d) = n then raise exception 'patch1_failed'; end if;
  n := length(d);
  d := replace(d, $a$    if coalesce(array_length(v_qids, 1), 0) < v_nq then raise exception 'no_questions'; end if;$a$,
$a$    if coalesce(array_length(v_qids, 1), 0) < v_nq then raise exception 'no_questions'; end if;
    if not v_prac and random() < 0.5 then
      select x.id into v_wrong from public.arena_rounds r, unnest(r.qids) with ordinality x(id, i)
       where r.student_id = v_sid and r.subject = v_subj and r.status = 'done' and r.created_at between now() - interval '30 days' and now() - interval '5 days'
         and (r.ans -> (x.i::int - 1) ->> 'ok') = 'false' and not (x.id = any (v_qids))
         and exists (select 1 from private.arena_q a where a.id = x.id and not a.game and private.arena_gok(a.grade, v_gr))
         and not exists (select 1 from public.arena_rounds r2 where r2.student_id = v_sid and r2.created_at > now() - interval '5 days' and x.id = any (r2.qids))
       order by random() limit 1;
      if v_wrong is not null then v_qids[1 + floor(random() * v_nq)::int] := v_wrong; end if;
    end if;$a$);
  if length(d) = n then raise exception 'patch2_failed'; end if;
  execute d;
end $m$;
