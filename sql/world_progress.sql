-- v847 (Khalid «ابدأ» 2026-11-30): arena names without the island title, and progress per world.
-- 1) Public arena name = «لاعب 945» (same number as before), no pearl-diving title.
create or replace function private.arena_nick(p_sid uuid)
 returns text language sql stable security definer set search_path to ''
as $function$
  select 'لاعب ' || coalesce(
    (select substring(nick from '([0-9]+)$') from public.arena_players where student_id = p_sid),
    (100 + abs(hashtext(p_sid::text)) % 900)::text)
$function$;

-- 2) arena_home also returns wpts = points earned in each world ({"cont":120,"art":40,...}),
--    from finished rounds whose subject is 'world:island'. The app turns them into stations and islands.
do $do$
declare d text;
begin
  d := pg_get_functiondef('public.arena_home(uuid)'::regprocedure);
  if position('''wpts''' in d) = 0 then
    d := replace(d, '''nick'', private.arena_nick(v_sid),',
      '''nick'', private.arena_nick(v_sid), ''wpts'', coalesce((select jsonb_object_agg(z.w, z.p) from (select split_part(r.subject, '':'', 1) w, coalesce(sum(r.pts), 0) p from public.arena_rounds r where r.student_id = v_sid and r.status = ''done'' and r.subject like ''%:%'' group by 1) z), ''{}''::jsonb),');
    execute d;
  end if;
end $do$;
