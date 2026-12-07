-- 2026-12-07 (Khalid «توكل على الله»): students re-enter from another device with a secret they chose:
-- 3 pictures in order (kind 'pic', e.g. '6-0-3') or a 4-digit PIN (kind 'pin'). Additive only.
create table if not exists public.student_secrets (
  student_id uuid primary key references public.students(id) on delete cascade,
  kind text not null check (kind in ('pic','pin')),
  hash text not null,
  fails int not null default 0,
  locked_until timestamptz,
  asked_mid boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.student_secrets enable row level security;
revoke all on public.student_secrets from anon, authenticated;

create or replace function public.student_secret_info(p_token uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_r public.student_secrets;
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then return jsonb_build_object('_err','bad_token'); end if;
  select * into v_r from public.student_secrets where student_id = v_sid;
  return jsonb_build_object('kind', v_r.kind, 'asked_mid', coalesce(v_r.asked_mid, false));
end $$;

create or replace function public.student_secret_set(p_token uuid, p_kind text, p_secret text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_s text := trim(coalesce(p_secret,''));
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then return jsonb_build_object('_err','bad_token'); end if;
  if p_kind = 'pin' then
    if v_s !~ '^[0-9]{4}$' then return jsonb_build_object('_err','bad_secret'); end if;
    if v_s ~ '^(.)\1{3}$' or v_s in ('1234','4321','0123','3210','2345','5432','3456','6543','4567','7654','5678','8765','6789','9876','1212','2121','1122','1010','2580','0852','1357','2468')
      then return jsonb_build_object('_err','easy_pin'); end if;
  elsif p_kind = 'pic' then
    if v_s !~ '^[0-8]-[0-8]-[0-8]$' then return jsonb_build_object('_err','bad_secret'); end if;
  else return jsonb_build_object('_err','bad_secret'); end if;
  insert into public.student_secrets(student_id, kind, hash)
    values (v_sid, p_kind, extensions.crypt(v_s, extensions.gen_salt('bf', 8)))
  on conflict (student_id) do update set kind = excluded.kind, hash = excluded.hash, fails = 0, locked_until = null, updated_at = now();
  return jsonb_build_object('ok', true, 'kind', p_kind);
end $$;

create or replace function public.student_secret_asked(p_token uuid)
returns void language sql security definer set search_path to '' as $$
  update public.student_secrets set asked_mid = true where student_id = private.student_from_token(p_token);
$$;

-- which way a taken name in this class signs in (null = no secret yet → personal code only)
create or replace function public.student_secret_kind(p_join text, p_student uuid)
returns jsonb language sql security definer set search_path to '' as $$
  select jsonb_build_object('kind', x.kind, 'locked', x.locked_until > now())
  from public.students s join public.classes c on c.id = s.class_id
  left join public.student_secrets x on x.student_id = s.id
  where s.id = p_student and c.join_code = upper(trim(p_join));
$$;

create or replace function public.student_secret_login(p_join text, p_student uuid, p_secret text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_s public.students; v_c public.classes; v_r public.student_secrets; v_tok uuid;
begin
  if private.rl_blocked('secret', 30, 600) then return jsonb_build_object('_err','too_many'); end if;
  select s.* into v_s from public.students s join public.classes c on c.id = s.class_id
   where s.id = p_student and c.join_code = upper(trim(p_join));
  if not found then return jsonb_build_object('_err','invalid_join'); end if;
  select * into v_r from public.student_secrets where student_id = v_s.id for update;
  if not found then return jsonb_build_object('_err','no_secret'); end if;
  if v_r.locked_until > now() then
    return jsonb_build_object('_err','secret_locked:' || ceil(extract(epoch from v_r.locked_until - now()) / 60)::int);
  end if;
  if v_r.hash <> extensions.crypt(trim(coalesce(p_secret,'')), v_r.hash) then
    perform private.rl_hit('secret');
    update public.student_secrets set fails = fails + 1,
      locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' end,
      updated_at = now()
     where student_id = v_s.id;
    if v_r.fails + 1 >= 5 then
      update public.student_secrets set fails = 0 where student_id = v_s.id;
      return jsonb_build_object('_err','secret_locked:15');
    end if;
    return jsonb_build_object('_err','secret_wrong:' || (5 - (v_r.fails + 1)));
  end if;
  update public.student_secrets set fails = 0, locked_until = null where student_id = v_s.id;
  select * into v_c from public.classes where id = v_s.class_id;
  insert into public.student_sessions(student_id) values (v_s.id) returning token into v_tok;
  return jsonb_build_object('token', v_tok, 'code', v_s.code, 'student', jsonb_build_object('id', v_s.id, 'name', v_s.name),
    'class', jsonb_build_object('id', v_c.id, 'name', v_c.name, 'style', v_c.style));
end $$;

grant execute on function public.student_secret_info(uuid), public.student_secret_set(uuid,text,text), public.student_secret_asked(uuid),
  public.student_secret_kind(text,uuid), public.student_secret_login(text,uuid,text) to anon, authenticated;
