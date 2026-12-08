-- Pearls v1 (Khalid 2026-12-06, «تطوير ٢»): wallet + daily shell gift. ADDITIVE ONLY (new tables/functions, nothing existing changed).
-- Start 100 (new and existing students, given when the wallet is first opened). Shell = 50, next shell 24h after the last tap.
create table if not exists public.pearl_wallets (
  student_id uuid primary key references public.students(id) on delete cascade,
  bal int not null default 0 check (bal >= 0),
  last_shell timestamptz,
  created_at timestamptz not null default now());
create table if not exists public.pearl_log (
  id bigserial primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  delta int not null, bal int not null, reason text not null, ref uuid,
  created_at timestamptz not null default now());
create index if not exists pearl_log_sid on public.pearl_log(student_id, created_at desc);
alter table public.pearl_wallets enable row level security;
alter table public.pearl_log enable row level security;

create or replace function private.pearl_cfg() returns jsonb language sql immutable set search_path to '' as
$$ select jsonb_build_object('start', 100, 'shell', 50, 'shell_h', 24) $$;

create or replace function private.pearl_wallet(p_sid uuid) returns public.pearl_wallets
 language plpgsql security definer set search_path to '' as $$
declare w public.pearl_wallets; v_start int := (private.pearl_cfg()->>'start')::int;
begin
  select * into w from public.pearl_wallets where student_id = p_sid for update;
  if not found then
    insert into public.pearl_wallets(student_id, bal) values (p_sid, v_start) on conflict do nothing;
    select * into w from public.pearl_wallets where student_id = p_sid for update;
    insert into public.pearl_log(student_id, delta, bal, reason) values (p_sid, v_start, w.bal, 'start');
  end if;
  return w;
end $$;

create or replace function public.pearl_home(p_token uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; w public.pearl_wallets; c jsonb := private.pearl_cfg(); v_next timestamptz;
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then raise exception 'bad_token'; end if;
  w := private.pearl_wallet(v_sid);
  v_next := w.last_shell + make_interval(hours => (c->>'shell_h')::int);
  return jsonb_build_object('bal', w.bal, 'shell', c->'shell',
    'ready', (w.last_shell is null or now() >= v_next),
    'next', case when w.last_shell is null or now() >= v_next then null else v_next end, 'now', now());
end $$;

create or replace function public.pearl_shell(p_token uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; w public.pearl_wallets; c jsonb := private.pearl_cfg(); v_amt int := (private.pearl_cfg()->>'shell')::int; v_h int := (private.pearl_cfg()->>'shell_h')::int;
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then raise exception 'bad_token'; end if;
  w := private.pearl_wallet(v_sid);
  if w.last_shell is not null and now() < w.last_shell + make_interval(hours => v_h) then
    return jsonb_build_object('ok', false, 'bal', w.bal, 'next', w.last_shell + make_interval(hours => v_h), 'now', now());
  end if;
  update public.pearl_wallets set bal = bal + v_amt, last_shell = now() where student_id = v_sid returning * into w;
  insert into public.pearl_log(student_id, delta, bal, reason) values (v_sid, v_amt, w.bal, 'shell');
  return jsonb_build_object('ok', true, 'got', v_amt, 'bal', w.bal, 'next', w.last_shell + make_interval(hours => v_h), 'now', now());
end $$;

revoke all on function private.pearl_wallet(uuid), public.pearl_home(uuid), public.pearl_shell(uuid) from public;
grant execute on function public.pearl_home(uuid), public.pearl_shell(uuid) to anon, authenticated;
