-- v679 (Khalid 2026-11-29): solo players get an automatic name «beat ###» (3 random digits, 4 when 3 are taken); no name step.
do $$ declare d text; begin
  d := pg_get_functiondef('public.solo_signup(text,text,text,text,text,int)'::regprocedure);
  d := replace(d, 'if not (coalesce(p_nick, '''') = any (private.arena_words(v_k))) then raise exception ''bad_nick''; end if;', '');
  d := replace(d, 'v_nick := private.solo_num_nick(p_nick);', 'v_nick := private.solo_num_nick(''beat'');');
  if d not like '%solo_num_nick(''beat'')%' or d like '%bad_nick%' then raise exception 'solo_signup patch failed'; end if;
  execute d;
end $$;
