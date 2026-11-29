-- v666 (Khalid «نفذ» 2026-11-29): «العب بدون رمز». A student account with no class that plays only the arena.
-- Kuwait only (Cloudflare country header when present), max 3 new accounts per device per day, nickname from the dice lists.

-- Khalid's word lists (boys / girls / shared second word)
create or replace function private.arena_words(p_kind text) returns text[] language sql immutable set search_path to '' as $$
  select case p_kind
    when 'b' then array['صقر','شاهين','فهد','مشاري','نواف','مشعل','غانم','ماجد','خالد','علي','سالم','مصعب']
    when 'g' then array['دانة','لولوة','ريم','موزة','حصة','سبيكة','فطوم','فرح']
    else array['البحر','الديرة','الفريج','السيف','البر','الدقيقة','الدانة','الخليج'] end
$$;

create table if not exists private.solo_log (at timestamptz not null default now(), cc text, ok boolean, hdr text);

create or replace function private.req_country() returns text language sql stable set search_path to '' as $$
  select nullif(upper(btrim(coalesce(nullif(current_setting('request.headers', true), '')::json->>'cf-ipcountry', ''))), '')
$$;

-- arena_profile: allow an optional number after the two words («صقر البحر 7»), kept from signup
create or replace function public.arena_profile(p_token uuid, p_nick text, p_av text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_a text; v_b text; v_n text;
begin
  v_sid := private.student_from_token(p_token);
  if p_av is null or p_av !~ '^[bg][1-4]$' then raise exception 'bad_avatar'; end if;
  v_a := split_part(coalesce(p_nick, ''), ' ', 1); v_b := split_part(coalesce(p_nick, ''), ' ', 2); v_n := split_part(coalesce(p_nick, ''), ' ', 3);
  if p_nick is distinct from concat_ws(' ', v_a, v_b, nullif(v_n, ''))
     or (v_n <> '' and v_n !~ '^[1-9][0-9]?$')
     or not (v_a = any (private.arena_words('b') || private.arena_words('g'))) or not (v_b = any (private.arena_words('x'))) then
    raise exception 'bad_nick';
  end if;
  insert into public.arena_players (student_id, nick, av) values (v_sid, p_nick, p_av)
    on conflict (student_id) do update set nick = excluded.nick, av = excluded.av, updated_at = now();
  return jsonb_build_object('nick', p_nick, 'av', p_av);
end $$;

create or replace function public.solo_signup(p_gender text, p_avatar text, p_district text, p_nick text, p_device text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_cc text := private.req_country(); v_k text := 'b'; v_a text; v_b text; v_nick text; v_n int := 1; v_s public.students; v_tok uuid;
begin
  if private.rl_blocked('solo', 10, 300) then return jsonb_build_object('_err', 'too_many'); end if;
  insert into private.solo_log(cc, ok, hdr) values (v_cc, v_cc is null or v_cc = 'KW',
    (select string_agg(k, ',') from json_object_keys(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json) k));
  if v_cc is not null and v_cc <> 'KW' then return jsonb_build_object('_err', 'not_kw'); end if;
  if coalesce(p_gender, '') not in ('m', 'f') then raise exception 'bad_gender'; end if;
  if p_avatar is not null and p_avatar !~ '^p([1-9]|1[0-2])$' then raise exception 'bad_avatar'; end if;
  if coalesce(p_district, '') not in ('العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير') then raise exception 'bad_district'; end if;
  v_a := split_part(coalesce(p_nick, ''), ' ', 1); v_b := split_part(coalesce(p_nick, ''), ' ', 2); if p_gender = 'f' then v_k := 'g'; end if;
  if p_nick is distinct from v_a || ' ' || v_b or not (v_a = any (private.arena_words(v_k)))
     or not (v_b = any (private.arena_words('x'))) then raise exception 'bad_nick'; end if;
  if p_device is not null and (select count(*) from public.students where class_id is null and device = left(p_device, 64) and created_at > now() - interval '1 day') >= 3 then
    return jsonb_build_object('_err', 'device_limit'); end if;
  perform private.rl_hit('solo');
  v_nick := p_nick;
  while exists (select 1 from public.arena_players where nick = v_nick) and v_n < 99 loop v_n := v_n + 1; v_nick := p_nick || ' ' || v_n; end loop;
  insert into public.students (class_id, name, code, gender, avatar, district, device)
    values (null, v_nick, private.new_code(), p_gender, p_avatar, p_district, left(p_device, 64)) returning * into v_s;
  insert into public.arena_players (student_id, nick, av) values (v_s.id, v_nick, v_k || '1');
  insert into public.student_sessions (student_id) values (v_s.id) returning token into v_tok;
  return jsonb_build_object('token', v_tok, 'code', v_s.code, 'nick', v_nick, 'student', jsonb_build_object('id', v_s.id, 'name', v_nick));
end $$;
grant execute on function public.solo_signup(text, text, text, text, text) to anon, authenticated;

-- personal code login works for class-less (solo) students too; class comes back null
create or replace function private.student_login_impl(p_code text) returns jsonb
language plpgsql security definer set search_path to 'public', 'private' as $$
declare v_s public.students; v_c public.classes; v_tok uuid;
begin
  select * into v_s from public.students where code = upper(trim(p_code)) and (class_id is not null or (deleted_at is null and del_from is null));
  if not found then raise exception 'invalid_code'; end if;
  select * into v_c from public.classes where id = v_s.class_id;
  insert into public.student_sessions(student_id) values (v_s.id) returning token into v_tok;
  return jsonb_build_object('token', v_tok, 'student', jsonb_build_object('id', v_s.id, 'name', v_s.name),
    'class', case when v_c.id is null then null else jsonb_build_object('id', v_c.id, 'name', v_c.name, 'style', v_c.style) end);
end $$;

-- what a solo student sees on «أنا»
create or replace function public.solo_me(p_token uuid) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v public.students;
begin
  v_sid := private.student_from_token(p_token);
  select * into v from public.students where id = v_sid;
  return jsonb_build_object('solo', v.class_id is null, 'id', v.id, 'name', v.name, 'code', v.code, 'gender', v.gender, 'avatar', v.avatar, 'district', v.district,
    'nick', private.arena_nick(v.id));
end $$;
grant execute on function public.solo_me(uuid) to anon, authenticated;
