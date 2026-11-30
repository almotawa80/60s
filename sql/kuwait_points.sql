-- v923 (Khalid chose «بنقاط الكويت بس» 2026-12-01): arena_home also returns kpts = points from Kuwait-world rounds only
-- (subject '*', the Kuwait islands mix). The app opens Kuwait islands, titles and promotions from kpts instead of the overall level.
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  if position('''kpts''' in d) = 0 then
    d := replace(d, '''nick'', private.arena_nick(v_sid),',
      '''nick'', private.arena_nick(v_sid), ''kpts'', coalesce((select sum(r.pts) from public.arena_rounds r where r.student_id = v_sid and r.status = ''done'' and r.subject = ''*''), 0),');
    execute d;
  end if;
end $do$;
