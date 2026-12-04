-- v1185 (Khalid 2026-12-04, ChatGPT review point 1): the class join link no longer shows full student names.
-- 1) names are masked: first name + first letter of the second name + first letter of the family («محمد ع. ع.»)
-- 2) the name list closes 3 days after the teacher last added a name; then students enter with their personal code
create or replace function private.name_mask(p text, p_full2 boolean default false) returns text
language plpgsql immutable set search_path to '' as $f$
declare w text[]; n int; f text; i int := 2; ini text;
begin
  w := regexp_split_to_array(regexp_replace(trim(coalesce(p,'')), '\s+', ' ', 'g'), ' '); n := coalesce(array_length(w, 1), 0);
  if n = 0 then return ''; end if;
  f := w[1];
  if n >= 2 and w[1] in ('عبد', 'أبو', 'ابو', 'أم', 'ام') then f := w[1] || ' ' || w[2]; i := 3; end if;
  if n < i then return f; end if;
  ini := case when p_full2 then w[i] else left(regexp_replace(w[i], '^ال', ''), 1) || '.' end;
  if n = i then return f || ' ' || ini; end if;
  return f || ' ' || ini || ' ' || left(regexp_replace(w[n], '^ال', ''), 1) || '.';
end $f$;

create or replace function private.class_join_info_impl(p_join text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'private' as $function$
declare v public.classes; t text; v_last timestamptz; v_closed boolean;
begin
  select * into v from public.classes where join_code = upper(trim(p_join)) and self_join;
  if v.id is null then raise exception 'invalid_join'; end if;
  select display_name into t from public.teachers where id = v.teacher_id;
  select max(created_at) into v_last from public.students where class_id = v.id and approved;
  -- classes made before this change get their 3 days from the day it went live
  v_closed := v_last is not null and greatest(v_last, timestamptz '2026-12-04 14:00+00') < now() - interval '3 days';
  return jsonb_build_object('class', v.name, 'teacher', t, 'style', v.style, 'closed', v_closed,
    'names', case when v_closed then '[]'::jsonb else coalesce((
      with s as (select s.id, s.name, private.name_mask(s.name) m,
                   exists (select 1 from public.student_sessions ss where ss.student_id = s.id) tk
                 from public.students s where s.class_id = v.id and s.approved),
           d as (select id, tk, case when count(*) over (partition by m) > 1 then private.name_mask(name, true) else m end m from s)
      select jsonb_agg(jsonb_build_object('id', id, 'name', m, 'taken', tk) order by m) from d), '[]'::jsonb) end);
end $function$;

-- picking a name from the list only works while the list is open
create or replace function private.join_pick_open(p_class uuid) returns boolean
language sql stable security definer set search_path to '' as $f$
  select coalesce(greatest((select max(created_at) from public.students where class_id = p_class and approved), timestamptz '2026-12-04 14:00+00') >= now() - interval '3 days', true)
$f$;

create or replace function private.student_join_impl(p_join text, p_name text, p_student uuid, p_device text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'private' as $function$
declare v public.classes; v_s public.students; v_name text := regexp_replace(trim(coalesce(p_name,'')), '\s+', ' ', 'g'); v_tok uuid;
begin
  select * into v from public.classes where join_code = upper(trim(p_join)) and self_join;
  if v.id is null then raise exception 'invalid_join'; end if;
  if p_student is not null then
    select * into v_s from public.students where id = p_student and class_id = v.id;
    if v_s.id is null then raise exception 'invalid_join'; end if;
    if not private.join_pick_open(v.id) and not (p_device is not null and v_s.device = left(p_device, 64)) then raise exception 'join_closed'; end if;
    if exists (select 1 from public.student_sessions where student_id = v_s.id) and not (p_device is not null and v_s.device = left(p_device, 64)) then raise exception 'name_taken'; end if;
    update public.students set device = coalesce(device, left(p_device, 64)) where id = v_s.id;
  else
    if length(v_name) < 5 or length(v_name) > 60 or v_name !~ '^[ء-ي ]+$' or v_name !~ ' ' then raise exception 'bad_name'; end if;
    select * into v_s from public.students where class_id = v.id and name = v_name;
    if v_s.id is not null then
      if exists (select 1 from public.student_sessions where student_id = v_s.id) and not (p_device is not null and v_s.device = left(p_device, 64)) then raise exception 'name_taken'; end if;
    else
      if (select count(*) from public.students where class_id = v.id) >= 200 then raise exception 'class_full'; end if;
      insert into public.students(class_id, name, code, approved, device)
        values (v.id, v_name, private.new_code(), false, left(p_device, 64)) returning * into v_s;
    end if;
  end if;
  select string_agg(s2.name, ' ، ') into v_name from public.students s2 where s2.class_id = v.id and s2.id <> v_s.id and p_device is not null and s2.device = left(p_device, 64);
  if v_name is not null then raise exception 'device_taken:%', v_name; end if;
  insert into public.student_sessions(student_id) values (v_s.id) returning token into v_tok;
  return jsonb_build_object('token', v_tok, 'code', v_s.code, 'student', jsonb_build_object('id', v_s.id, 'name', v_s.name),
    'class', jsonb_build_object('id', v.id, 'name', v.name, 'style', v.style));
end $function$;
