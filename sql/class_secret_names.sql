-- 2026-12-07: names in a class that have a secret (pictures / PIN), masked like the join list; used when the name list is closed (additive)
create or replace function public.class_secret_names(p_join text)
returns jsonb language sql security definer set search_path to '' as $$
  with s as (select s.id, s.name, private.name_mask(s.name) m
               from public.students s join public.classes c on c.id = s.class_id
               join public.student_secrets x on x.student_id = s.id
              where c.join_code = upper(trim(p_join)) and c.self_join and s.approved),
       d as (select id, case when count(*) over (partition by m) > 1 then private.name_mask(name, true) else m end m from s)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', m, 'taken', true) order by m), '[]'::jsonb) from d;
$$;
grant execute on function public.class_secret_names(text) to anon, authenticated;
