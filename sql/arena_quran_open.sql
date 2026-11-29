-- 2026-11-29: open the Quran island (Quran curricula public)
create or replace function private.arena_open() returns text[] language sql immutable set search_path to '' as $$
  select array['التربية الإسلامية','اللغة العربية','الرياضيات','القرآن الكريم','عامة']::text[]
$$;
