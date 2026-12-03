-- 2026-12-03 (Khalid «رقم ٣»): a student who already has a class and enters another class code moves with the SAME account
-- (level, badges, stickers, attempts stay). The new class's empty placeholder/new row is dropped; the old row changes class.
create or replace function public.student_move_class(p_old uuid, p_join text, p_name text, p_student uuid, p_device text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; o public.students; t public.students; v_o uuid; v_tok uuid; v_cls public.classes;
begin
  v_o := private.student_from_token(p_old);
  select * into o from public.students where id = v_o for update;
  if o.class_id is null then raise exception 'invalid_session'; end if;
  r := public.student_join(p_join, p_name, p_student, p_device);
  if r ? '_err' then return r; end if;
  select * into t from public.students where id = (r -> 'student' ->> 'id')::uuid for update;
  if t.id is null or t.id = o.id or t.class_id = o.class_id then return r; end if;
  -- the new row already has progress (an old player of that class): keep the normal join
  if exists (select 1 from public.attempts where student_id = t.id) then return r; end if;
  delete from public.students where id = t.id;            -- cascades the session just created
  update public.students set class_id = t.class_id, name = t.name, approved = t.approved,
         device = coalesce(left(p_device, 64), o.device), claim_at = null where id = o.id;
  insert into public.student_sessions(student_id) values (o.id) returning token into v_tok;
  select * into v_cls from public.classes where id = t.class_id;
  return jsonb_build_object('token', v_tok, 'code', o.code, 'moved', true,
    'student', jsonb_build_object('id', o.id, 'name', t.name),
    'class', jsonb_build_object('id', v_cls.id, 'name', v_cls.name, 'style', v_cls.style));
end $$;
revoke all on function public.student_move_class(uuid, text, text, uuid, text) from public;
grant execute on function public.student_move_class(uuid, text, text, uuid, text) to anon, authenticated;
