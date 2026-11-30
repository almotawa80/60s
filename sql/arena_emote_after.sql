-- result-screen reaction (pos -1, once per round). NOT applied yet: apply with the Night Sea release.
CREATE OR REPLACE FUNCTION public.arena_emote(p_token uuid, p_round uuid, p_k text, p_t numeric)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
declare v_sid uuid;
begin
  v_sid := private.student_from_token(p_token);
  if not (p_k = any (array['laugh','cry','strong','fire','clap','wow'])) then return; end if;
  if coalesce(p_t, 0) < 0 then
    update public.arena_rounds set emo = emo || jsonb_build_object('k', p_k, 'pos', -1, 't', 0)
     where id = p_round and student_id = v_sid and status = 'done'
       and not exists (select 1 from jsonb_array_elements(emo) e where (e->>'pos')::int = -1);
    return;
  end if;
  update public.arena_rounds
     set emo = emo || jsonb_build_object('k', p_k, 'pos', pos, 't', round(greatest(0, least(coalesce(p_t, 0), secs))::numeric, 1))
   where id = p_round and student_id = v_sid and status = 'playing' and jsonb_array_length(emo) < 3;
end $function$;
