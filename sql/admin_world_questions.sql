-- Admin page «أسئلة التحدي»: world questions by world/island, with play stats; on/off + level.
create or replace function public.admin_wq(p_w text default null, p_isl text default null)
returns jsonb language plpgsql security definer set search_path to '' as $f$
begin
  if not exists(select 1 from private.admins where user_id = auth.uid()) then raise exception 'not_admin'; end if;
  if p_isl is null then
    return coalesce((select jsonb_agg(jsonb_build_object('w', w, 'isl', isl, 'on', n_on, 'off', n_off, 'e', e, 'm', m, 'h', h) order by w, isl) from (
      select payload->>'w' w, payload->>'isl' isl, count(*) filter (where status = 'approved') n_on, count(*) filter (where status <> 'approved') n_off,
             count(*) filter (where status = 'approved' and level = 'easy') e, count(*) filter (where status = 'approved' and level = 'medium') m, count(*) filter (where status = 'approved' and level = 'hard') h
        from public.questions where owner_id is null and coalesce(payload->>'isl', '') <> '' and coalesce(payload->>'w', '') <> '' group by 1, 2) z), '[]'::jsonb);
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'body', q.body, 'options', q.options, 'correct_index', q.correct_index, 'level', q.level,
      'on', q.status = 'approved', 'image', q.image, 'payload', q.payload, 'n', coalesce(s.n, 0), 'ok', coalesce(s.ok, 0)) order by q.status <> 'approved', q.level, q.created_at)
    from public.questions q
    left join lateral (select count(*) n, count(*) filter (where (r.ans -> (x.i::int - 1) ->> 'ok')::boolean) ok
        from public.arena_rounds r, unnest(r.qids) with ordinality x(id, i)
       where x.id = q.id and r.qids @> array[q.id] and jsonb_array_length(r.ans) >= x.i) s on true
   where q.owner_id is null and q.payload->>'w' = p_w and q.payload->>'isl' = p_isl), '[]'::jsonb);
end $f$;

create or replace function public.admin_wq_set(p_q uuid, p_on boolean default null, p_level text default null)
returns void language plpgsql security definer set search_path to '' as $f$
begin
  if not exists(select 1 from private.admins where user_id = auth.uid()) then raise exception 'not_admin'; end if;
  if p_level is not null and p_level not in ('easy', 'medium', 'hard') then raise exception 'bad_level'; end if;
  update public.questions set status = case when p_on is null then status when p_on then 'approved' else 'draft' end,
         level = coalesce(p_level, level) where id = p_q and owner_id is null;
  if not found then raise exception 'not_found'; end if;
  insert into private.admin_log(admin_id, teacher_id, action) values (auth.uid(), null, 'wq_set ' || p_q::text || ' ' || coalesce(p_on::text, '') || ' ' || coalesce(p_level, ''));
end $f$;
revoke all on function public.admin_wq(text, text) from public, anon; grant execute on function public.admin_wq(text, text) to authenticated;
revoke all on function public.admin_wq_set(uuid, boolean, text) from public, anon; grant execute on function public.admin_wq_set(uuid, boolean, text) to authenticated;
