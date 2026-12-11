-- APPLIED 2026-12-10 (migrations kw_grid_q_helper + kw_grid_topics)
-- private.kw_grid_q(lv, sids) -> {q: 27 qids (3 per cell, cell 4 one level harder), top: 9 topic keys from kw_rot(9)}
-- kw_grid_start: c := c || kw_grid_q(v_lv, array[v_sid]); v_q/v_top from it (replaces random loop + island names)
-- kw_lqids grid branch: v_q := kw_grid_q(v_lv, '{}')->'q'
-- kw_seek grid 'top': topics of qids[1],[4],..[25] via private.kw_pool
create or replace function private.kw_grid_q(p_lv text, p_sids uuid[]) returns jsonb
language plpgsql volatile set search_path = '' as $f$
declare t text[]; arr text[] := '{}'; a uuid[]; m uuid[]; i int;
  v_lc text := case p_lv when 'easy' then 'medium' else 'hard' end;
begin
  t := private.kw_rot(9);
  for i in 1..9 loop if i <> 5 then arr := arr || array[t[i], t[i], t[i]]; end if; end loop;
  a := private.kw_pick(p_lv, arr, p_sids);
  m := private.kw_pick(v_lc, array[t[5], t[5], t[5]], p_sids);
  return jsonb_build_object('q', to_jsonb(a[1:12] || m || a[13:24]), 'top', to_jsonb(t[1:9]));
end $f$;
