-- v829 (Khalid «ليش بنت وطالع لها اسم ولد؟» 2026-11-30): the title follows the character the student picked (girl character → girl title),
-- then students.gender, then arena_players.av. Before, a mixed-class girl (gender null) wearing a girl character got a boy title.
create or replace function private.arena_title(p_sid uuid) returns text language sql stable security definer set search_path to '' as $function$
  with s as (select avatar, gender from public.students where id = p_sid),
       p as (select coalesce((select pts from public.arena_players where student_id = p_sid), 0) pts,
                    case when (select avatar from s) ~ '^(p([7-9]|1[0-2])|[a-z]g[0-9])$' then 'g'
                         when (select avatar from s) ~ '^(p[1-6]|[a-z]b[0-9])$' then 'b'
                         when (select gender from s) = 'f' then 'g'
                         when (select gender from s) = 'm' then 'b'
                         else coalesce(left((select av from public.arena_players where student_id = p_sid), 1), 'b') end g),
       l as (select ((private.arena_lvl(p.pts::int))->>'n')::int n, p.g from p),
       i as (select case when n <= 3 then 1 when n <= 6 then 2 when n <= 10 then 3 when n <= 17 then 4 when n <= 24 then 5 when n <= 30 then 6 when n <= 40 then 7 when n <= 50 then 8 else 9 end k, g from l)
  select case when g = 'g' then (array['محارة','حصة','لولوة','موزة','جمان','جوهرة','جيون','درة','دانة'])[k]
              else (array['تباب','قلاف','سيب','غيص','نهام','سكوني','مجدمي','نوخذة','طواش'])[k] end from i
$function$;
