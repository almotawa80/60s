-- شارتا «المستكشف» و«النوخذة» (2026-12-04)
-- المستكشف = عدد الجزر اللي خلّصها (كل جزيرة يخلّصها تفتح اللي بعدها)
-- النوخذة = عدد العوالم اللي خلّص كل جزرها
create or replace function private.badges_isl(p_sid uuid)
returns jsonb language sql stable set search_path to '' as $f$
  with p as (select private.arena_isl_prog(p_sid) j),
  e as (select split_part(x.key, ':', 1) w, ((x.value->>0)::int >= (x.value->>1)::int) d
        from p, jsonb_each(p.j) x)
  select jsonb_build_array(
    jsonb_build_object('k', 'explorer', 'n', (select count(*) from e where d)),
    jsonb_build_object('k', 'captain', 'n', (select count(*) from (select w from e group by w having bool_and(d)) z)))
$f$;
revoke all on function private.badges_isl(uuid) from public, anon, authenticated;

do $do$
declare d text; n int;
begin
  d := pg_get_functiondef('public.student_home(uuid)'::regprocedure);
  if position('badges_isl' in d) > 0 then return; end if;
  n := (length(d) - length(replace(d, 'return jsonb_build_object(', ''))) / length('return jsonb_build_object(');
  if n <> 1 then raise exception 'anchor count %', n; end if;
  d := replace(d, 'return jsonb_build_object(',
    'if exists (select 1 from public.arena_players where student_id = v_sid) then v_badges := v_badges || private.badges_isl(v_sid); end if;
  return jsonb_build_object(');
  execute d;
end $do$;
