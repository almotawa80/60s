-- v824 (Khalid 2026-11-30): one player character per world, boy + girl (cb/cg student, eb/eg explorer, ab/ag astronaut, pb/pg painter, hb/hg history), all free.
alter table public.students drop constraint students_avatar_chk;
alter table public.students add constraint students_avatar_chk check (
  avatar is null
  or avatar = any (array['🦁','🐯','🐼','🦊','🐨','🐸','🦉','🦅','🐬','🐢','🦄','🐉','🚀','⚽','🏆','⭐','🐲','🦖','👑','💎','🌈','🛸','🦈','🐙','🦋','🍀','🎯','🔮','p1','p2','p3','p4','p5','p6','p7','p8','p9','p10','p11','p12'])
  or avatar ~ '^t[bg][1-9]$' or avatar ~ '^s[bg][1-6]$' or avatar ~ '^[ceaph][bg]1$');
do $$ declare d text; begin
  d := pg_get_functiondef('public.solo_signup'::regproc);
  if position('s[bg][1-6])$''' in d) = 0 then raise exception 'solo_signup pattern not found'; end if;
  execute replace(d, 's[bg][1-6])$''', 's[bg][1-6]|[ceaph][bg]1)$''');
end $$;
