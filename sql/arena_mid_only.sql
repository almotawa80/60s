-- Khalid 2026-12-01: in the public challenge (المناهج), curriculum questions of primary (1–5) and secondary (10–12) stay hidden until those stages' subjects are complete. Only grades 6–9 play for now.
-- (teachers' class challenges are not affected; undo = run again with «between 1 and 12»)
do $$ declare d text; begin
  d := pg_get_viewdef('private.arena_q'::regclass, true);
  d := regexp_replace(d, ';\s*$', '');
  d := 'select * from (' || d || ') z where z.grade is null or z.grade between 6 and 9';
  execute 'create or replace view private.arena_q as ' || d;
end $$;
-- check: select grade, count(*) from private.arena_q where grade is not null group by 1 order by 1;
