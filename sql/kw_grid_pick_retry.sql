-- beta 2026-12-07: a repeated pick of the same cell (client retry after a slow network) returns the same question in the same order instead of failing
CREATE OR REPLACE FUNCTION public.kw_grid_pick(p_token uuid, p_run uuid, p_cell integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_sid uuid; r public.kw_runs; s jsonb; v_i int; qq record; v_perm int[]; v_left numeric;
begin
  v_sid := private.student_from_token(p_token);
  select * into r from public.kw_runs where id = p_run and student_id = v_sid and kind = 'grid' for update;
  if not found or r.finished_at is not null then raise exception 'bad_run'; end if;
  s := r.bot;
  if (s->>'turn')::int = 1 and (s->>'p')::int = p_cell and s ? 'pm' then
    v_i := p_cell * 3 + (((s->'u'->>p_cell)::int - 1) % 3);
    select body, options into qq from public.questions where id = r.qids[v_i + 1];
    select array_agg(x::int order by o) into v_perm from jsonb_array_elements_text(s->'pm') with ordinality e(x, o);
  else
    if (s->>'turn')::int <> 1 or p_cell not between 0 and 8 or (s->'b'->>p_cell)::int <> 0 then raise exception 'bad_move'; end if;
    if (s->>'p')::int >= 0 then raise exception 'picked'; end if;
    v_i := p_cell * 3 + ((s->'u'->>p_cell)::int % 3);
    select body, options, correct_index into qq from public.questions where id = r.qids[v_i + 1];
    select array_agg(x order by random()) into v_perm from generate_series(0, 3) x;
    s := jsonb_set(jsonb_set(jsonb_set(jsonb_set(s, '{p}', to_jsonb(p_cell)), array['u', p_cell::text], to_jsonb((s->'u'->>p_cell)::int + 1)), '{k}', to_jsonb(array_position(v_perm, qq.correct_index) - 1)), '{pm}', to_jsonb(v_perm));
    update public.kw_runs set bot = s where id = r.id;
  end if;
  v_left := (s->'c'->>0)::numeric - greatest(0, extract(epoch from clock_timestamp()) - (s->>'ts')::numeric);
  return jsonb_build_object('b', qq.body, 'o', (select jsonb_agg(qq.options->p order by k) from unnest(v_perm) with ordinality w(p, k)), 'left', round(greatest(0, v_left), 1));
end $function$;
