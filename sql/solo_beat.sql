-- v679 (Khalid 2026-11-29): solo players get an automatic name «beat ###» (3 random digits, 4 when 3 are taken); no name step.
do $$ declare d text; begin
  d := pg_get_functiondef('public.solo_signup(text,text,text,text,text,int)'::regprocedure);
  d := replace(d, 'if not (coalesce(p_nick, '''') = any (private.arena_words(v_k))) then raise exception ''bad_nick''; end if;', '');
  d := replace(d, 'v_nick := private.solo_num_nick(p_nick);', 'v_nick := private.solo_num_nick(''beat'');');
  if d not like '%solo_num_nick(''beat'')%' or d like '%bad_nick%' then raise exception 'solo_signup patch failed'; end if;
  execute d;
end $$;

-- v680 (Khalid «حول الكل beat»): every arena name is «beat ###»: existing players, the fallback nick, and bots.
update public.arena_players set nick = private.solo_num_nick('beat') where coalesce(nick, '') not like 'beat %';
update public.students s set name = ap.nick from public.arena_players ap where ap.student_id = s.id and s.class_id is null;
create or replace function private.arena_nick(p_sid uuid) returns text language sql stable security definer set search_path to '' as $$
  select coalesce((select nullif(nick, '') from public.arena_players where student_id = p_sid), 'beat ' || (100 + abs(hashtext(p_sid::text)) % 900)::text)
$$;
do $$ declare d text; begin
  d := pg_get_functiondef('public.arena_start(uuid,text)'::regprocedure);
  d := replace(d, '''name'', (select w[1 + floor(random() * array_length(w, 1))::int] from (select private.arena_words(v_g) w) z) || '' '' ||', '''name'', ''beat '' || (100 + floor(random() * 900))::int::text,');
  d := replace(d, '(select w[1 + floor(random() * array_length(w, 1))::int] from (select private.arena_words(''x'') w) z),', '');
  if d not like '%''name'', ''beat '' ||%' or d like '%arena_words(''x'')%' then raise exception 'arena_start patch failed'; end if;
  execute d;
end $$;
