-- Khalid 2026-12-01: players without a class code can pick any grade 1–12 for المناهج (was 6–9 only)
CREATE OR REPLACE FUNCTION public.solo_set_grade(p_token uuid, p_grade integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_sid uuid;
begin
  v_sid := private.student_from_token(p_token);
  if p_grade not between 1 and 12 then raise exception 'bad_grade'; end if;
  update public.students set grade = p_grade where id = v_sid and class_id is null;
  return jsonb_build_object('grade', p_grade);
end $function$;
