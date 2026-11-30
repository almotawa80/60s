-- v900: arena questions also carry the lesson name and a short explanation (payload exp, else fact) for ابن سينا's mistakes review
create or replace function private.arena_qjson(p_round uuid, p_pos integer) returns jsonb
language sql stable security definer set search_path = '' as $function$
  select jsonb_build_object('position', p_pos, 'total', r.nq, 'secs', r.secs, 'body', q.body,
    'options', case when q.payload ->> 'kind' = 'game' then q.options
               else (select jsonb_agg(q.options -> ((r.perms -> p_pos ->> k)::int) order by k) from generate_series(0, 3) k) end)
    || case when q.payload ->> 'kind' = 'game' then jsonb_build_object('payload', q.payload) else '{}'::jsonb end
    || case when q.image is not null then jsonb_build_object('image', q.image, 'reveal', q.payload ->> 'reveal') else '{}'::jsonb end
    || jsonb_strip_nulls(jsonb_build_object('lesson', nullif(q.lesson, ''), 'exp', coalesce(nullif(q.payload ->> 'exp', ''), nullif(q.payload ->> 'fact', ''))))
  from public.arena_rounds r join public.questions q on q.id = r.qids[p_pos + 1]
  where r.id = p_round
$function$;
