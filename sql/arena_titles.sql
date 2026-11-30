-- v727 (Khalid «تمام» preview https://claude.ai/artifact/7YP8tpjvazrM8jgRQN6qoo): arena names carry a heritage title that grows with the islands.
-- Boys: قلاف تباب سيب غيص نهام سكوني مجدمي نوخذة طواش (2026-11-30: رضيف removed, طواش added last) · Girls: محارة حصة لولوة موزة جمان جوهرة جيوان درة دانة (2026-11-30)
-- Island i covers levels 1-3,4-6,7-10,11-17,18-24,25-30,31-40,41-50,51-60 (same as KW in app.js).
-- Name = title + the player's number (stored nicks are «beat 206»; only the number is kept).
create or replace function private.arena_title(p_sid uuid)
 returns text language sql stable security definer set search_path to ''
as $function$
  with p as (select coalesce((select pts from public.arena_players where student_id = p_sid), 0) pts,
                    coalesce(left((select av from public.arena_players where student_id = p_sid), 1),
                             case when (select gender from public.students where id = p_sid) = 'f' then 'g' else 'b' end) g),
       l as (select ((private.arena_lvl(p.pts::int))->>'n')::int n, p.g from p),
       i as (select case when n <= 3 then 1 when n <= 6 then 2 when n <= 10 then 3 when n <= 17 then 4 when n <= 24 then 5 when n <= 30 then 6 when n <= 40 then 7 when n <= 50 then 8 else 9 end k, g from l)
  select case when g = 'g' then (array['محارة','حصة','لولوة','موزة','جمان','جوهرة','جيوان','درة','دانة'])[k]
              else (array['قلاف','تباب','سيب','غيص','نهام','سكوني','مجدمي','نوخذة','طواش'])[k] end from i
$function$;

create or replace function private.arena_nick(p_sid uuid)
 returns text language sql stable security definer set search_path to ''
as $function$
  select private.arena_title(p_sid) || ' ' || coalesce(
    (select substring(nick from '([0-9]+)$') from public.arena_players where student_id = p_sid),
    (100 + abs(hashtext(p_sid::text)) % 900)::text)
$function$;
