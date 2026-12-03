-- v1129 (Khalid 2026-12-03 «نفذ 75», cap 60): islands open by questions KNOWN (answered right at least once), not points.
-- need = least(ceil(75% of island's non-game questions), 60). Tier inside an island follows that progress (3q → 4q → 6q).
create or replace function private.arena_known_ids(p_sid uuid) returns uuid[] language sql stable set search_path to '' as $$
  select coalesce(array_agg(distinct x.id), '{}') from public.arena_rounds r, unnest(r.qids) with ordinality x(id, i)
   where r.student_id = p_sid and (r.ans -> (x.i::int - 1) ->> 'ok') = 'true'
$$;
create or replace function private.arena_isl_prog(p_sid uuid) returns jsonb language sql stable set search_path to '' as $$
  with k as (select unnest(private.arena_known_ids(p_sid)) id),
  t as (select q.subj, count(*) n, count(k.id) kn from private.arena_q q left join k on k.id = q.id
         where not q.game and q.subj ~ '^[a-z]+:[a-z]+$' and q.subj <> 'isl:mix' group by q.subj)
  select coalesce(jsonb_object_agg(subj, jsonb_build_array(kn, least(ceil(n * 0.75)::int, 60), n)), '{}') from t
$$;
create or replace function private.arena_kw_cur(p_sid uuid) returns text language plpgsql stable set search_path to '' as $$
declare p jsonb := private.arena_isl_prog(p_sid); k text;
begin
  foreach k in array array['qaruh','awha','maradim','kubbar','umnaml','miskan','warba','failaka','bubiyan'] loop
    if p ? ('isl:' || k) and (p->('isl:' || k)->>0)::int < (p->('isl:' || k)->>1)::int then return k; end if;
  end loop;
  return 'bubiyan';
end $$;
create or replace function private.arena_rsubj(p_sid uuid, p_subj text) returns text language sql stable set search_path to '' as $$
  select case when p_subj = '*' then 'isl:' || private.arena_kw_cur(p_sid) else p_subj end
$$;
create or replace function private.arena_tier2(p_sid uuid, p_subj text, p_lvl integer) returns jsonb language plpgsql stable set search_path to '' as $$
declare p jsonb; f numeric;
begin
  if p_subj = 'isl:mix' then return private.arena_tier((private.arena_lvl(private.arena_kpts(p_sid))->>'n')::int); end if;
  if p_subj ~ '^[a-z]+:[a-z]+$' then
    p := private.arena_isl_prog(p_sid) -> p_subj;
    f := case when p is null or (p->>1)::int = 0 then 0 else (p->>0)::numeric / (p->>1)::int end;
    return private.arena_tier(case when f < 1.0/3 then 1 when f < 2.0/3 then 11 else 31 end)
      || jsonb_build_object('levels', case when f < 1.0/3 then '["easy","medium"]'::jsonb else '["easy","medium","hard"]'::jsonb end);
  end if;
  return private.arena_tier(p_lvl);
end $$;
do $do$ declare d text; o text;
begin
  d := pg_get_functiondef('public.arena_start'::regproc); o := d;
  d := replace(d, $x$where student_id = v_sid and created_at > now() - interval '7 days') y7)$x$,
                  $x$where student_id = v_sid and created_at > now() - interval '1 day' union select unnest(private.arena_known_ids(v_sid))) y7)$x$);
  if d = o then raise exception 'arena_start patch 1 failed'; end if; o := d;
  d := replace(d, $x$from (select id from private.arena_pick(v_subj, v_levels, '{}'::uuid[], v_nq, v_secs, v_gr) id) z; end if;$x$,
                  $x$from (select id from private.arena_pick(v_subj, v_levels, private.arena_known_ids(v_sid), v_nq, v_secs, v_gr) id) z; end if; if coalesce(array_length(v_qids, 1), 0) < v_nq then select array_agg(id) into v_qids from (select id from private.arena_pick(v_subj, v_levels, '{}'::uuid[], v_nq, v_secs, v_gr) id) z; end if;$x$);
  if d = o then raise exception 'arena_start patch 2 failed'; end if;
  execute d;
  d := pg_get_functiondef('public.arena_home'::regproc); o := d;
  d := replace(d, $x$'kpts', private.arena_kpts(v_sid),$x$, $x$'kpts', private.arena_kpts(v_sid), 'iprog', private.arena_isl_prog(v_sid), 'kwc', private.arena_kw_cur(v_sid),$x$);
  if d = o then raise exception 'arena_home patch failed'; end if;
  execute d;
end $do$;
