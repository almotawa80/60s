-- Shuffle question order when a recorded round is reused; opponent answers and emotes follow.
do $m$
declare d text;
begin
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure);
  if position('v_ord int[]' in d) > 0 then return; end if;
  d := replace(d, 'v_gr int;', 'v_gr int; v_ord int[];');
  d := replace(d, 'v_qids := v_o.qids;',
    'v_ord := array(select g from generate_series(1, v_nq) g order by random());
    v_qids := array(select v_o.qids[k] from unnest(v_ord) with ordinality u(k, i) order by i);');
  d := replace(d, $a$'emo', coalesce(v_o.emo, '[]'::jsonb),$a$,
    $a$'emo', (select coalesce(jsonb_agg(case when e ? 'pos' and array_position(v_ord, (e->>'pos')::int + 1) is not null then jsonb_set(e, '{pos}', to_jsonb(array_position(v_ord, (e->>'pos')::int + 1) - 1)) else e end), '[]'::jsonb) from jsonb_array_elements(coalesce(v_o.emo, '[]'::jsonb)) e),$a$);
  d := replace(d, $a$'ans', (select jsonb_agg(jsonb_build_object('ok', (e->>'ok')::boolean, 't', (e->>'t')::numeric) order by i) from jsonb_array_elements(v_o.ans) with ordinality z(e, i)))$a$,
    $a$'ans', (select jsonb_agg(jsonb_build_object('ok', (v_o.ans->(k-1)->>'ok')::boolean, 't', (v_o.ans->(k-1)->>'t')::numeric) order by i) from unnest(v_ord) with ordinality u(k, i)))$a$);
  if position('unnest(v_ord) with ordinality u(k, i)))' in d) = 0 or position('jsonb_set(e, ''{pos}''' in d) = 0 then raise exception 'patch_failed'; end if;
  execute d;
end $m$;
