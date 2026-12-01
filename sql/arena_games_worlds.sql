-- Memory mini-games in every island (2026-12-01): until now only sol:mercury had the 32 games.
-- Each other island gets 3 copies (easy, medium, hard; three different games), so its rounds can carry one game like the riddles island.
-- Copies keep the game payload, only w/isl change. Undo: delete from public.questions where source = 'game' and payload->>'copy' = 'w1';
do $$ declare r record; lv text; s public.questions; used text[]; n int := 0; begin
  for r in select distinct split_part(subj, ':', 1) w, split_part(subj, ':', 2) i from private.arena_q
            where subj ~ '^[a-z]+:[a-z]+$' and subj <> 'sol:mercury' and not exists (select 1 from private.arena_q g where g.subj = arena_q.subj and g.game) loop
    used := '{}';
    foreach lv in array array['easy', 'medium', 'hard'] loop
      select q.* into s from public.questions q join private.arena_q a on a.id = q.id
       where a.game and a.subj = 'sol:mercury' and q.level = lv and not ((q.payload->>'g') = any (used)) order by random() limit 1;
      if s.id is null then continue; end if;
      used := used || (s.payload->>'g');
      insert into public.questions (owner_id, qtype, level, body, options, correct_index, payload, status, source, subject, curriculum_id, image, lesson)
      values (null, s.qtype, s.level, s.body, s.options, s.correct_index, s.payload || jsonb_build_object('w', r.w, 'isl', r.i, 'copy', 'w1'), 'approved', 'game', s.subject, s.curriculum_id, s.image, s.lesson);
      n := n + 1;
    end loop;
  end loop;
  raise notice 'games added: %', n;
end $$;
