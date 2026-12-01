-- v958 admin search (Khalid «تمام نفذ» on proposal 2, 2026-12-01): + world filter, kind 'new' (صح وخطأ + رتّب), p_count returns only the number.
drop function if exists public.admin_wq_find(text, text, boolean, text, text);
create or replace function public.admin_wq_find(p_kind text default null, p_level text default null, p_on boolean default null, p_perf text default null, p_q text default null, p_w text default null, p_count boolean default false)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v jsonb;
begin
  if not exists(select 1 from private.admins where user_id = auth.uid()) then raise exception 'not_admin'; end if;
  with b as (
    select q.*, case when q.payload->>'kind' = 'game' then 'game' when q.payload->>'kind' = 'order' then 'ord'
                     when q.image is not null then 'img' when jsonb_array_length(q.options) = 2 then 'tf' else 'txt' end k
      from public.questions q
     where q.owner_id is null and coalesce(q.payload->>'w', '') <> '' and coalesce(q.payload->>'isl', '') <> ''
       and (p_w is null or q.payload->>'w' = p_w)
       and (p_level is null or q.level = p_level)
       and (p_on is null or (q.status = 'approved') = p_on)
       and (p_q is null or btrim(p_q) = '' or q.body ilike '%' || btrim(p_q) || '%' or q.options::text ilike '%' || btrim(p_q) || '%')),
  f as (
    select b.*, coalesce(s.n, 0) n, coalesce(s.ok, 0) ok from b
      left join lateral (select count(*) n, count(*) filter (where (r.ans -> (x.i::int - 1) ->> 'ok')::boolean) ok
          from public.arena_rounds r, unnest(r.qids) with ordinality x(id, i)
         where x.id = b.id and r.qids @> array[b.id] and jsonb_array_length(r.ans) >= x.i) s on true
     where (p_kind is null or b.k = p_kind or (p_kind = 'new' and b.k in ('tf', 'ord')))
       and (p_perf is null or (p_perf = 'bad' and coalesce(s.n, 0) >= 5 and s.ok::numeric / s.n < .25) or (p_perf = 'never' and coalesce(s.n, 0) = 0)))
  select case when p_count then to_jsonb((select count(*) from f)) else
    coalesce((select jsonb_agg(jsonb_build_object('id', id, 'body', body, 'options', options, 'correct_index', correct_index, 'level', level, 'on', status = 'approved',
             'image', image, 'payload', payload, 'w', payload->>'w', 'isl', payload->>'isl', 'k', k, 'n', n, 'ok', ok) order by payload->>'w', payload->>'isl', case when n > 0 then ok::numeric / n else 2 end)
      from (select * from f limit 300) z), '[]'::jsonb) end into v;
  return v;
end $f$;
revoke all on function public.admin_wq_find(text, text, boolean, text, text, text, boolean) from public, anon;
grant execute on function public.admin_wq_find(text, text, boolean, text, text, text, boolean) to authenticated;
