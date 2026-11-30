-- «تحدَّ ربعك» (Khalid «تمام» 2026-11-30): a player shares a finished arena round as a link;
-- a friend plays the same questions against that recorded round. Normal arena points apply.
create table if not exists public.arena_dares (
  code text primary key,
  round uuid not null references public.arena_rounds(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  seen_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists arena_dares_round on public.arena_dares(round);
alter table public.arena_dares enable row level security;

-- create (or reuse) the dare code for one of my finished rounds
create or replace function public.arena_dare_create(p_token uuid, p_round uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_r public.arena_rounds; v_code text;
begin
  v_sid := private.student_from_token(p_token);
  select * into v_r from public.arena_rounds where id = p_round and student_id = v_sid;
  if not found or v_r.status <> 'done' or coalesce((v_r.opp->>'prac')::boolean, false) then raise exception 'round_not_found'; end if;
  select code into v_code from public.arena_dares where round = p_round;
  if v_code is null then
    loop
      v_code := substr(translate(upper(encode(extensions.gen_random_bytes(6), 'base64')), '+/=0O1IL', 'XYZ23456'), 1, 6);
      begin insert into public.arena_dares (code, round, student_id) values (v_code, p_round, v_sid); exit;
      exception when unique_violation then end;
    end loop;
  end if;
  return jsonb_build_object('code', v_code, 'nick', private.arena_nick(v_sid),
    'me', (select count(*) filter (where (e->>'ok')::boolean) from jsonb_array_elements(v_r.ans) e), 'nq', v_r.nq,
    't', round((select coalesce(sum((e->>'t')::numeric), 0) from jsonb_array_elements(v_r.ans) e))::int);
end $$;

-- what the friend sees before accepting (no token needed)
create or replace function public.arena_dare_peek(p_code text)
returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('nick', private.arena_nick(d.student_id), 'avatar', s.avatar, 'av', p.av, 'gender', s.gender,
    'lvl', r.lvl, 'nq', r.nq, 'subject', r.subject,
    'me', (select count(*) filter (where (e->>'ok')::boolean) from jsonb_array_elements(r.ans) e),
    't', round((select coalesce(sum((e->>'t')::numeric), 0) from jsonb_array_elements(r.ans) e))::int)
  from public.arena_dares d join public.arena_rounds r on r.id = d.round join public.students s on s.id = d.student_id
  left join public.arena_players p on p.student_id = d.student_id
  where d.code = upper(p_code)
$$;

-- the friend plays the same questions against the recorded round
create or replace function public.arena_dare_start(p_token uuid, p_code text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_d public.arena_dares; v_o public.arena_rounds; v_opp jsonb; v_perms jsonb; v_id uuid;
begin
  v_sid := private.student_from_token(p_token);
  select * into v_d from public.arena_dares where code = upper(p_code);
  if not found then raise exception 'dare_not_found'; end if;
  if v_d.student_id = v_sid then raise exception 'dare_own'; end if;
  select * into v_o from public.arena_rounds where id = v_d.round;
  if exists (select 1 from public.arena_rounds where student_id = v_sid and opp_round = v_o.id and opp->>'dare' is not null) then raise exception 'dare_done'; end if;
  insert into public.arena_players (student_id) values (v_sid) on conflict do nothing;
  update public.arena_rounds set status = 'left' where student_id = v_sid and status = 'playing';
  v_opp := jsonb_build_object('dare', v_d.code, 'name', private.arena_nick(v_o.student_id),
    'avatar', (select avatar from public.students where id = v_o.student_id), 'lvl', v_o.lvl,
    'av', (select av from public.arena_players where student_id = v_o.student_id), 'emo', coalesce(v_o.emo, '[]'::jsonb),
    'ans', (select jsonb_agg(jsonb_build_object('ok', (e->>'ok')::boolean, 't', (e->>'t')::numeric) order by i) from jsonb_array_elements(v_o.ans) with ordinality z(e, i)));
  select jsonb_agg((select jsonb_agg(k order by random()) from generate_series(0, 3) k where g = g)) into v_perms from generate_series(1, v_o.nq) g;
  insert into public.arena_rounds (student_id, subject, lvl, nq, secs, qids, perms, opp_round, opp, served_at)
    values (v_sid, v_o.subject, v_o.lvl, v_o.nq, v_o.secs, v_o.qids, v_perms, v_o.id, v_opp, now() + interval '6 seconds')
    returning id into v_id;
  return jsonb_build_object('round', v_id, 'subject', v_o.subject, 'lvl', v_o.lvl, 'nq', v_o.nq, 'secs', v_o.secs,
    'opp', v_opp, 'question', private.arena_qjson(v_id, 0));
end $$;

-- results of friends who accepted my dares and that I have not seen yet (marks them seen)
create or replace function public.arena_dare_news(p_token uuid)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_sid uuid; v_out jsonb;
begin
  v_sid := private.student_from_token(p_token);
  select coalesce(jsonb_agg(jsonb_build_object('nick', private.arena_nick(r.student_id), 'result', r.result) order by r.created_at), '[]'::jsonb) into v_out
    from public.arena_rounds r join public.arena_dares d on d.round = r.opp_round
   where d.student_id = v_sid and r.status = 'done' and r.opp->>'dare' is not null and r.created_at > coalesce(d.seen_at, '-infinity');
  update public.arena_dares set seen_at = now() where student_id = v_sid;
  return v_out;
end $$;

grant execute on function public.arena_dare_create(uuid, uuid), public.arena_dare_peek(text), public.arena_dare_start(uuid, text), public.arena_dare_news(uuid) to anon, authenticated;
