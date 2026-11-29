-- v648 (Khalid): tapping an island = practice without an opponent. arena_start('prac:<subject>') makes a round
-- flagged opp.prac = true; it gives no points, does not count games/wins, and is never used as someone's recorded opponent.
do $$
declare s text;
begin
  select pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure) into s;
  if position('v_prac' in s) = 0 then
    s := replace(s, 'v_subj text;', 'v_subj text; v_prac boolean := p_subject like ''prac:%''; v_ps text := regexp_replace(p_subject, ''^prac:'', '''');');
    s := replace(s, 'v_subj := case when p_subject = ''*'' then private.arena_spin(v_levels) else p_subject end;',
                    'v_subj := case when v_ps = ''*'' then private.arena_spin(v_levels) else v_ps end;');
    s := replace(s, 'where r.status = ''done'' and r.subject = v_subj',
                    'where r.status = ''done'' and r.subject = v_subj and not v_prac and coalesce((r.opp->>''prac'')::boolean, false) = false');
    s := replace(s, 'jsonb_build_object(''bot'', true, ''name'', ''خصم آلي'', ''av'', ''bot'');',
                    'jsonb_build_object(''bot'', true, ''name'', ''خصم آلي'', ''av'', ''bot'', ''prac'', v_prac);');
    -- a practice round must not pick up a waiting live match
    s := replace(s, 'if v_id is not null and exists', 'if v_id is not null and not v_prac and exists');
    execute s;
  end if;
  select pg_get_functiondef('private.arena_finish(uuid,integer)'::regprocedure) into s;
  if position('prac' in s) = 0 then
    s := replace(s, 'select pts into v_old from public.arena_players',
      'if coalesce((v_r.opp->>''prac'')::boolean, false) then v_tot := 0; end if;
  select pts into v_old from public.arena_players');
    s := replace(s, 'update public.arena_players set pts = pts + v_tot, games = games + 1, wins = wins + (v_res = ''win'')::int, updated_at = now() where student_id = v_r.student_id;',
      'if not coalesce((v_r.opp->>''prac'')::boolean, false) then update public.arena_players set pts = pts + v_tot, games = games + 1, wins = wins + (v_res = ''win'')::int, updated_at = now() where student_id = v_r.student_id; end if;');
    s := replace(s, '''x2'', v_r.subject = private.arena_day(),', '''x2'', v_r.subject = private.arena_day() and v_tot > 0, ''prac'', coalesce((v_r.opp->>''prac'')::boolean, false),');
    execute s;
  end if;
end $$;
