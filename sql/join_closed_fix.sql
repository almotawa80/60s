-- v1195 (ChatGPT review point 1 follow-up): close the two gaps in the class join link.
-- 1) typing a name that already exists in the class now obeys the 5-day list lock too
-- 2) a student whose saved device is empty no longer slips past the lock / «name taken» checks
create or replace function private.student_join_impl(p_join text, p_name text, p_student uuid, p_device text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'private' as $function$
declare v public.classes; v_s public.students; v_name text := regexp_replace(trim(coalesce(p_name,'')), '\s+', ' ', 'g'); v_tok uuid; v_same boolean;
begin
  select * into v from public.classes where join_code = upper(trim(p_join)) and self_join;
  if v.id is null then raise exception 'invalid_join'; end if;
  if p_student is not null then
    select * into v_s from public.students where id = p_student and class_id = v.id;
    if v_s.id is null then raise exception 'invalid_join'; end if;
  else
    if length(v_name) < 5 or length(v_name) > 60 or v_name !~ '^[ء-ي ]+$' or v_name !~ ' ' then raise exception 'bad_name'; end if;
    select * into v_s from public.students where class_id = v.id and name = v_name;
  end if;
  if v_s.id is not null then
    v_same := coalesce(p_device is not null and v_s.device is not null and v_s.device = left(p_device, 64), false);
    if v_s.approved and not private.join_pick_open(v.id) and not v_same then raise exception 'join_closed'; end if;
    if exists (select 1 from public.student_sessions where student_id = v_s.id) and not v_same then raise exception 'name_taken'; end if;
    update public.students set device = coalesce(device, left(p_device, 64)) where id = v_s.id;
  else
    if (select count(*) from public.students where class_id = v.id) >= 200 then raise exception 'class_full'; end if;
    insert into public.students(class_id, name, code, approved, device)
      values (v.id, v_name, private.new_code(), false, left(p_device, 64)) returning * into v_s;
  end if;
  select string_agg(s2.name, ' ، ') into v_name from public.students s2 where s2.class_id = v.id and s2.id <> v_s.id and p_device is not null and s2.device = left(p_device, 64);
  if v_name is not null then raise exception 'device_taken:%', v_name; end if;
  insert into public.student_sessions(student_id) values (v_s.id) returning token into v_tok;
  return jsonb_build_object('token', v_tok, 'code', v_s.code, 'student', jsonb_build_object('id', v_s.id, 'name', v_s.name),
    'class', jsonb_build_object('id', v.id, 'name', v.name, 'style', v.style));
end $function$;
