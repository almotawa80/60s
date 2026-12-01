-- v980 (Khalid 2026-12-01): one account per player.
-- 1) Game Center link for players without a class code (iPhone app). The edge function «gc» verifies Apple's signature, then calls gc_apply.
-- 2) New no-code accounts: 3 per device for life (deleting does not give the slot back); after that one new account per 30 days.
-- Safe to run more than once.

alter table public.students add column if not exists gc_id text;
create unique index if not exists students_gc_id_key on public.students (gc_id) where gc_id is not null;

create table if not exists private.solo_dev (device text not null, at timestamptz not null default now());
create index if not exists solo_dev_device on private.solo_dev (device);
insert into private.solo_dev (device, at)
  select device, created_at from public.students
  where class_id is null and device is not null and not exists (select 1 from private.solo_dev limit 1);

create or replace function public.gc_apply(p_gc text, p_mode text, p_token uuid default null) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v public.students; v_sid uuid; v_tok uuid;
begin
  if coalesce(p_gc, '') = '' then raise exception 'bad_gc'; end if;
  select * into v from public.students where gc_id = p_gc;
  if p_mode = 'find' then
    if v.id is null or v.class_id is not null or v.deleted_at is not null or v.del_from is not null or v.del_req is not null then
      return jsonb_build_object('found', false); end if;
    insert into public.student_sessions (student_id) values (v.id) returning token into v_tok;
    return jsonb_build_object('found', true, 'token', v_tok, 'code', v.code, 'name', coalesce(private.arena_nick(v.id), v.name));
  end if;
  v_sid := private.student_from_token(p_token);
  if v.id = v_sid then return jsonb_build_object('linked', true); end if;
  if v.id is not null then return jsonb_build_object('linked', false, 'other', coalesce(private.arena_nick(v.id), v.name)); end if;
  if exists (select 1 from public.students where id = v_sid and (class_id is not null or gc_id is not null)) then
    return jsonb_build_object('linked', false); end if;
  update public.students set gc_id = p_gc where id = v_sid;
  return jsonb_build_object('linked', true, 'new', true);
end $$;
revoke all on function public.gc_apply(text, text, uuid) from public, anon, authenticated;
grant execute on function public.gc_apply(text, text, uuid) to service_role;

-- solo_signup: lifetime device limit + log every new account
do $do$
declare d text;
begin
  select pg_get_functiondef('public.solo_signup(text,text,text,text,text,integer)'::regprocedure) into d;
  if position('private.solo_dev' in d) > 0 then raise notice 'solo_signup already patched'; return; end if;
  d := replace(d,
    $a$if p_device is not null and (select count(*) from public.students where class_id is null and device = left(p_device, 64) and created_at > now() - interval '1 day') >= 3 then$a$,
    $b$if p_device is not null and (select count(*) from private.solo_dev where device = left(p_device, 64)) >= 3
     and exists (select 1 from private.solo_dev where device = left(p_device, 64) and at > now() - interval '30 days') then$b$);
  d := replace(d,
    $a$  insert into public.arena_players (student_id, nick, av)$a$,
    $b$  if p_device is not null then insert into private.solo_dev (device) values (left(p_device, 64)); end if;
  insert into public.arena_players (student_id, nick, av)$b$);
  if (length(d) - length(replace(d, 'private.solo_dev', ''))) / length('private.solo_dev') <> 3 then raise exception 'patch failed: solo_signup text changed'; end if;
  execute d;
end $do$;
