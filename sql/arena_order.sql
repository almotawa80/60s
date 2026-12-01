-- Arena: «رتّب» questions (payload.kind='order', options stored in the right order, 3-4 items).
-- Display order follows the round's perm (indices >= n skipped); the client sends 10^n + tapped display indices (like the class round).
create or replace function private.arena_ord_map(p_perm jsonb, p_n int) returns int[] language sql immutable set search_path to '' as $f$
  select array(select (p_perm ->> k)::int from generate_series(0, 3) k where (p_perm ->> k)::int < p_n order by k)
$f$;
create or replace function private.arena_ord_ok(p_map int[], p_n int, p_code int) returns boolean language sql immutable set search_path to '' as $f$
  select p_code is not null and length(p_code::text) = p_n + 1 and left(p_code::text, 1) = '1'
     and array(select p_map[substr(p_code::text, 1 + i, 1)::int + 1] from generate_series(1, p_n) i order by i) = array(select g from generate_series(0, p_n - 1) g order by g)
$f$;
do $m$ declare d text; n int; begin
  d := pg_get_viewdef('private.arena_q'::regclass);
  if position('order' in d) = 0 then
    n := length(d);
    d := replace(d, '(jsonb_array_length(q.options) = 4)', $a$((jsonb_array_length(q.options) = 4) OR ((q.payload ->> 'kind'::text) = 'order'::text))$a$);
    d := replace(d, $a$(COALESCE((q.payload ->> 'kind'::text), ''::text) = ''::text) AND ((q.qtype$a$,
                    $a$((COALESCE((q.payload ->> 'kind'::text), ''::text) = ''::text) OR (((q.payload ->> 'kind'::text) = 'order'::text) AND (jsonb_array_length(q.options) = ANY (ARRAY[3, 4])))) AND ((q.qtype$a$);
    if length(d) < n + 150 then raise exception 'view_patch_failed'; end if;
    execute 'create or replace view private.arena_q as ' || d;
  end if;
  d := pg_get_functiondef('private.arena_qjson(uuid,integer)'::regprocedure);
  if position('''ord''' in d) = 0 then
    n := length(d);
    d := replace(d, $a$'options', case when q.payload ->> 'kind' = 'game' or jsonb_array_length(q.options) = 2 then q.options$a$,
                    $a$'options', case when q.payload ->> 'kind' = 'game' or jsonb_array_length(q.options) = 2 then q.options
               when q.payload ->> 'kind' = 'order' then (select jsonb_agg(q.options -> m order by i) from unnest(private.arena_ord_map(r.perms -> p_pos, jsonb_array_length(q.options))) with ordinality u(m, i))$a$);
    d := replace(d, $a$|| case when jsonb_array_length(q.options) = 2 then$a$, $a$|| case when q.payload ->> 'kind' = 'order' then jsonb_build_object('ord', true) else '{}'::jsonb end
    || case when jsonb_array_length(q.options) = 2 then$a$);
    if length(d) < n + 200 then raise exception 'qjson_patch_failed'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.arena_answer(uuid,uuid,integer,integer)'::regprocedure);
  if position('v_ordq' in d) = 0 then
    d := replace(d, 'v_tf boolean;', 'v_tf boolean; v_ordq boolean; v_map int[];');
    n := length(d);
    d := replace(d, $a$if v_tf then v_disp := v_q.correct_index; end if;$a$,
                    $a$if v_tf then v_disp := v_q.correct_index; end if;
  v_ordq := v_q.payload ->> 'kind' = 'order'; if v_ordq then v_map := private.arena_ord_map(v_r.perms -> p_pos, jsonb_array_length(v_q.options)); v_disp := null; end if;$a$);
    d := replace(d, 'if p_chosen is not null and p_chosen between 0 and 3 and', 'if p_chosen is not null and (p_chosen between 0 and 3 or v_ordq) and');
    d := replace(d, 'when v_tf then p_chosen = v_q.correct_index', 'when v_tf then p_chosen = v_q.correct_index when v_ordq then private.arena_ord_ok(v_map, jsonb_array_length(v_q.options), p_chosen)');
    d := replace(d, $a$v_base := jsonb_build_object('correct', v_ok, 'correct_index', v_disp, 'speed', v_sp);$a$,
                    $a$v_base := jsonb_build_object('correct', v_ok, 'correct_index', v_disp, 'speed', v_sp) || case when v_ordq then jsonb_build_object('order', (select jsonb_agg(array_position(v_map, g) - 1 order by g) from generate_series(0, jsonb_array_length(v_q.options) - 1) g)) else '{}'::jsonb end;$a$);
    if length(d) < n + 400 then raise exception 'answer_patch_failed'; end if;
    execute d;
  end if;
  d := pg_get_functiondef('public.arena_help(uuid,uuid,text)'::regprocedure);
  if position('''order''' in d) = 0 then
    n := length(d);
    d := replace(d, $a$if (v_game or jsonb_array_length(v_q.options) = 2) and p_kind in ('fanar')$a$,
                    $a$if (v_game or jsonb_array_length(v_q.options) = 2 or v_q.payload ->> 'kind' = 'order') and p_kind in ('fanar')$a$);
    if length(d) = n then raise exception 'help_patch_failed'; end if;
    execute d;
  end if;
end $m$;
