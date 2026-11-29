-- v667 (Khalid 2026-11-29 «ماجد و٣ او ٤ ارقام»): no two-word nicknames. The solo player picks a first name
-- from his list and the server adds a free 3-digit number («ماجد 482»); 4 digits once a name runs out.
-- arena_profile no longer validates/changes the nick (it only saves the picture), so old and new nicks both keep working.

-- 20 boys + 20 girls (Khalid «متساوية»)
create or replace function private.arena_words(p_kind text) returns text[] language sql immutable set search_path to '' as $$
  select case p_kind
    when 'b' then array['صقر','شاهين','فهد','مشاري','نواف','مشعل','غانم','ماجد','خالد','علي','سالم','مصعب','محمد','عبدالله','فيصل','يوسف','حمد','بدر','طلال','ناصر']
    when 'g' then array['دانة','لولوة','ريم','موزة','حصة','سبيكة','منيرة','فرح','نورة','فاطمة','مريم','شيخة','العنود','دلال','سارة','لطيفة','هيا','جود','روان','شهد']
    else array['البحر','الديرة','الفريج','السيف','البر','الدقيقة','الدانة','الخليج'] end
$$;

create or replace function public.arena_profile(p_token uuid, p_nick text, p_av text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_n text;
begin
  v_sid := private.student_from_token(p_token);
  if p_av is null or p_av !~ '^[bg][1-4]$' then raise exception 'bad_avatar'; end if;
  v_n := private.arena_nick(v_sid);
  insert into public.arena_players (student_id, nick, av) values (v_sid, v_n, p_av)
    on conflict (student_id) do update set av = excluded.av, updated_at = now();
  return jsonb_build_object('nick', v_n, 'av', p_av);
end $$;

create or replace function private.solo_num_nick(p_name text) returns text
language plpgsql volatile set search_path to '' as $$
declare v text; i int := 0;
begin
  loop
    i := i + 1;
    v := p_name || ' ' || case when i <= 40 then (100 + floor(random() * 900))::int else (1000 + floor(random() * 9000))::int end;
    exit when not exists (select 1 from public.arena_players where nick = v) or i > 200;
  end loop;
  return v;
end $$;

create or replace function public.solo_signup(p_gender text, p_avatar text, p_district text, p_nick text, p_device text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_cc text := private.req_country(); v_k text := 'b'; v_nick text; v_s public.students; v_tok uuid;
begin
  if private.rl_blocked('solo', 10, 300) then return jsonb_build_object('_err', 'too_many'); end if;
  insert into private.solo_log(cc, ok, hdr) values (v_cc, v_cc is null or v_cc = 'KW',
    (select string_agg(k, ',') from json_object_keys(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json) k));
  if v_cc is not null and v_cc <> 'KW' then return jsonb_build_object('_err', 'not_kw'); end if;
  if coalesce(p_gender, '') not in ('m', 'f') then raise exception 'bad_gender'; end if;
  if p_avatar is not null and p_avatar !~ '^p([1-9]|1[0-2])$' then raise exception 'bad_avatar'; end if;
  if coalesce(p_district, '') not in ('العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير') then raise exception 'bad_district'; end if;
  if p_gender = 'f' then v_k := 'g'; end if;
  if not (coalesce(p_nick, '') = any (private.arena_words(v_k))) then raise exception 'bad_nick'; end if;
  if p_device is not null and (select count(*) from public.students where class_id is null and device = left(p_device, 64) and created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('_err', 'device_limit'); end if;
  perform private.rl_hit('solo');
  v_nick := private.solo_num_nick(p_nick);
  insert into public.students (class_id, name, code, gender, avatar, district, device)
    values (null, v_nick, private.new_code(), p_gender, p_avatar, p_district, left(p_device, 64)) returning * into v_s;
  insert into public.arena_players (student_id, nick, av) values (v_s.id, v_nick, v_k || '1');
  insert into public.student_sessions (student_id) values (v_s.id) returning token into v_tok;
  return jsonb_build_object('token', v_tok, 'code', v_s.code, 'nick', v_nick, 'student', jsonb_build_object('id', v_s.id, 'name', v_nick));
end $$;
grant execute on function public.solo_signup(text, text, text, text, text) to anon, authenticated;
