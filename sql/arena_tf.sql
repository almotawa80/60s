-- Arena: true/false questions (options exactly ["صح","خطأ"]) play inside normal rounds: fixed order, no shuffle, no «الفنار».
do $m$ declare d text; n int; begin
  -- 1) view: allow TF next to 4-option questions
  d := pg_get_viewdef('private.arena_q'::regclass);
  if position('صح' in d) = 0 then
    n := length(d);
    d := replace(d, '(jsonb_array_length(q.options) = 4)', $a$((jsonb_array_length(q.options) = 4) OR (q.options = '["صح", "خطأ"]'::jsonb))$a$);
    if length(d) = n then raise exception 'view_patch_failed'; end if;
    execute 'create or replace view private.arena_q as ' || d;
  end if;
  -- 2) question json: TF keeps its own order and says so
  d := pg_get_functiondef('private.arena_qjson(uuid,integer)'::regprocedure);
  if position('''tf''' in d) = 0 then
    d := replace(d, $a$'options', case when q.payload ->> 'kind' = 'game' then q.options$a$,
                    $a$'options', case when q.payload ->> 'kind' = 'game' or jsonb_array_length(q.options) = 2 then q.options$a$);
    d := replace(d, $a$|| case when q.image is not null$a$, $a$|| case when jsonb_array_length(q.options) = 2 then jsonb_build_object('tf', true) else '{}'::jsonb end
    || case when q.image is not null$a$);
    if position('''tf''' in d) = 0 then raise exception 'qjson_patch_failed'; end if;
    execute d;
  end if;
  -- 3) answer: TF compares the tapped index directly
  d := pg_get_functiondef('public.arena_answer(uuid,uuid,integer,integer)'::regprocedure);
  if position('v_tf' in d) = 0 then
    d := replace(d, 'v_base jsonb;', 'v_base jsonb; v_tf boolean;');
    n := length(d);
    d := replace(d, $a$if v_q.payload ->> 'kind' = 'game' then v_disp := 0; end if;$a$,
                    $a$if v_q.payload ->> 'kind' = 'game' then v_disp := 0; end if; v_tf := jsonb_array_length(v_q.options) = 2; if v_tf then v_disp := v_q.correct_index; end if;$a$);
    if length(d) = n then raise exception 'answer_patch1_failed'; end if;
    n := length(d);
    d := replace(d, $a$v_ok := case when v_q.payload ->> 'kind' = 'game' then (p_chosen = 0 and v_el >= 3)$a$,
                    $a$v_ok := case when v_q.payload ->> 'kind' = 'game' then (p_chosen = 0 and v_el >= 3) when v_tf then p_chosen = v_q.correct_index$a$);
    if length(d) = n then raise exception 'answer_patch2_failed'; end if;
    execute d;
  end if;
  -- 4) help: no «الفنار» on TF
  d := pg_get_functiondef('public.arena_help(uuid,uuid,text)'::regprocedure);
  if position('jsonb_array_length(v_q.options) = 2' in d) = 0 then
    n := length(d);
    d := replace(d, $a$if v_game and p_kind in ('fanar') then raise exception 'not_for_game'; end if;$a$,
                    $a$if (v_game or jsonb_array_length(v_q.options) = 2) and p_kind in ('fanar') then raise exception 'not_for_game'; end if;$a$);
    if length(d) = n then raise exception 'help_patch_failed'; end if;
    execute d;
  end if;
end $m$;
