-- v826 (Khalid 2026-11-30): solo signup is character only; district is optional (grade was already optional).
do $$ declare d text; o text := $o$if coalesce(p_district, '') not in ($o$; begin
  d := pg_get_functiondef('public.solo_signup'::regproc);
  if position(o in d) = 0 then raise exception 'pattern not found'; end if;
  execute replace(d, o, $n$if nullif(p_district, '') is not null and p_district not in ($n$);
end $$;
