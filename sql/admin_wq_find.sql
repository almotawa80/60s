-- Admin «أسئلة التحدي»: one search over every world (Khalid «تمام نفذ» 2026-12-01): kind, level, on/off, players' results, text.
create or replace function public.admin_wq_find(p_kind text default null, p_level text default null, p_on boolean default null, p_perf text default null, p_q text default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not exists(select 1 from private.admins where user_id = auth.uid()) then raise exception 'not_admin'; end if;
  return coalesce((select jsonb_agg(z.j order by z.o1, z.o2) from (
    select jsonb_build_object('id', q.id, 'body', q.body, 'options', q.options, 'correct_index', q.correct_index, 'level', q.level, 'on', q.status = 'approved',
             'image', q.image, 'payload', q.payload, 'w', q.payload->>'w', 'isl', q.payload->>'isl', 'n', coalesce(s.n, 0), 'ok', coalesce(s.ok, 0)) j,
           q.payload->>'w' o1, q.payload->>'isl' o2
      from (select * from public.questions q
             where q.owner_id is null and coalesce(q.payload->>'w', '') <> '' and coalesce(q.payload->>'isl', '') <> ''
               and (p_level is null or q.level = p_level)
               and (p_on is null or (q.status = 'approved') = p_on)
               and (p_q is null or btrim(p_q) = '' or q.body ilike '%' || btrim(p_q) || '%' or q.options::text ilike '%' || btrim(p_q) || '%')
               and (p_kind is null or p_kind = case when q.payload->>'kind' = 'game' then 'game' when q.payload->>'kind' = 'order' then 'ord'
                     when q.image is not null then 'img' when jsonb_array_length(q.options) = 2 then 'tf' else 'txt' end)) q
      left join lateral (select count(*) n, count(*) filter (where (r.ans -> (x.i::int - 1) ->> 'ok')::boolean) ok
          from public.arena_rounds r, unnest(r.qids) with ordinality x(id, i)
         where x.id = q.id and r.qids @> array[q.id] and jsonb_array_length(r.ans) >= x.i) s on true
     where p_perf is null or (p_perf = 'bad' and coalesce(s.n, 0) >= 5 and s.ok::numeric / s.n < .25) or (p_perf = 'never' and coalesce(s.n, 0) = 0)
     limit 300) z), '[]'::jsonb);
end $f$;
revoke all on function public.admin_wq_find(text, text, boolean, text, text) from public, anon;
grant execute on function public.admin_wq_find(text, text, boolean, text, text) to authenticated;
