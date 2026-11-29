-- v682 (Khalid 2026-11-29): solo player can change the district from «أنا»
create or replace function public.solo_set_district(p_token uuid, p_district text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_sid uuid;
begin
  v_sid := private.student_from_token(p_token);
  if coalesce(p_district, '') not in ('العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير') then raise exception 'bad_district'; end if;
  update public.students set district = p_district where id = v_sid and class_id is null;
  return jsonb_build_object('district', p_district);
end $$;
grant execute on function public.solo_set_district(uuid, text) to anon, authenticated;
