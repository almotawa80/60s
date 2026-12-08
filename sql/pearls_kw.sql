-- Pearls on Kuwait islands (Khalid 2026-12-06, «تطوير ٢»): entry fee + prize per island, islands open by player level. ADDITIVE ONLY.
-- 9 islands = 3 challenge types x 3: speed (qaruh, awha, maradim), grid (kubbar, umnaml, miskan), split minute (warba, failaka, bubiyan).
-- Fee is not refunded on quit/lose; a draw gives the fee back; a win pays the prize.
create table if not exists public.pearl_tickets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  isl smallint not null, fee int not null, prize int not null,
  round_id uuid unique, status text not null default 'open',
  created_at timestamptz not null default now(), settled_at timestamptz);
create index if not exists pearl_tickets_sid on public.pearl_tickets(student_id, created_at desc);
alter table public.pearl_tickets enable row level security;

create or replace function private.pearl_kw_cfg() returns jsonb language sql immutable set search_path to '' as $$
select '[{"k":"qaruh","t":"speed","fee":50,"prize":70,"lvl":1},
 {"k":"awha","t":"speed","fee":100,"prize":150,"lvl":4},
 {"k":"maradim","t":"speed","fee":150,"prize":250,"lvl":7},
 {"k":"kubbar","t":"grid","fee":120,"prize":150,"lvl":11},
 {"k":"umnaml","t":"grid","fee":250,"prize":400,"lvl":18},
 {"k":"miskan","t":"grid","fee":400,"prize":650,"lvl":25},
 {"k":"warba","t":"split","fee":300,"prize":450,"lvl":31},
 {"k":"failaka","t":"split","fee":500,"prize":800,"lvl":41},
 {"k":"bubiyan","t":"split","fee":800,"prize":1300,"lvl":51}]'::jsonb $$;

create or replace function private.pearl_lvl(p_sid uuid) returns int language sql stable security definer set search_path to '' as $$
select coalesce((private.arena_lvl(coalesce((select pts from public.arena_players where student_id = p_sid), 0))->>'n')::int, 1) $$;

create or replace function public.pearl_kw(p_token uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; w public.pearl_wallets;
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then raise exception 'bad_token'; end if;
  w := private.pearl_wallet(v_sid);
  return jsonb_build_object('bal', w.bal, 'lvl', private.pearl_lvl(v_sid), 'isl', private.pearl_kw_cfg());
end $$;

create or replace function public.pearl_enter(p_token uuid, p_isl int) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; w public.pearl_wallets; c jsonb; v_t uuid;
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then raise exception 'bad_token'; end if;
  c := private.pearl_kw_cfg()->p_isl;
  if c is null then raise exception 'bad_island'; end if;
  if private.pearl_lvl(v_sid) < (c->>'lvl')::int then return jsonb_build_object('ok', false, 'err', 'locked', 'lvl', (c->>'lvl')::int); end if;
  w := private.pearl_wallet(v_sid);
  if w.bal < (c->>'fee')::int then return jsonb_build_object('ok', false, 'err', 'no_pearls', 'bal', w.bal, 'fee', (c->>'fee')::int); end if;
  update public.pearl_wallets set bal = bal - (c->>'fee')::int where student_id = v_sid returning * into w;
  insert into public.pearl_tickets(student_id, isl, fee, prize) values (v_sid, p_isl, (c->>'fee')::int, (c->>'prize')::int) returning id into v_t;
  insert into public.pearl_log(student_id, delta, bal, reason, ref) values (v_sid, -(c->>'fee')::int, w.bal, 'enter', v_t);
  return jsonb_build_object('ok', true, 'ticket', v_t, 'bal', w.bal, 'fee', (c->>'fee')::int, 'prize', (c->>'prize')::int);
end $$;

create or replace function public.pearl_settle(p_token uuid, p_ticket uuid, p_round uuid) returns jsonb
 language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; tk public.pearl_tickets; r public.arena_rounds; w public.pearl_wallets; v_got int := 0; v_st text;
begin
  v_sid := private.student_from_token(p_token);
  if v_sid is null then raise exception 'bad_token'; end if;
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid for update;
  if not found then raise exception 'bad_ticket'; end if;
  w := private.pearl_wallet(v_sid);
  if tk.status <> 'open' then return jsonb_build_object('ok', false, 'status', tk.status, 'bal', w.bal); end if;
  select * into r from public.arena_rounds where id = p_round and student_id = v_sid;
  if not found or r.status <> 'done' or r.created_at < tk.created_at
     or r.subject <> 'isl:' || (private.pearl_kw_cfg()->tk.isl->>'k')
     or exists (select 1 from public.pearl_tickets where round_id = p_round) then
    return jsonb_build_object('ok', false, 'status', 'bad_round', 'bal', w.bal); end if;
  v_st := case r.result when 'win' then 'won' when 'draw' then 'draw' else 'lost' end;
  v_got := case v_st when 'won' then tk.prize when 'draw' then tk.fee else 0 end;
  update public.pearl_tickets set status = v_st, round_id = p_round, settled_at = now() where id = tk.id;
  if v_got > 0 then
    update public.pearl_wallets set bal = bal + v_got where student_id = v_sid returning * into w;
    insert into public.pearl_log(student_id, delta, bal, reason, ref) values (v_sid, v_got, w.bal, case v_st when 'won' then 'prize' else 'refund' end, tk.id);
  end if;
  return jsonb_build_object('ok', true, 'status', v_st, 'got', v_got, 'bal', w.bal);
end $$;

revoke all on function private.pearl_lvl(uuid), public.pearl_kw(uuid), public.pearl_enter(uuid, int), public.pearl_settle(uuid, uuid, uuid) from public;
grant execute on function public.pearl_kw(uuid), public.pearl_enter(uuid, int), public.pearl_settle(uuid, uuid, uuid) to anon, authenticated;
