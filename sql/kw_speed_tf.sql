-- صح/خطأ في لعبة السرعة بجزر الكويت: 8 أسئلة عادية + 2 صح/خطأ (للنسخة الجديدة فقط)
begin;

create table if not exists private.kw_tf_t (id uuid primary key, level text not null, topic text);
create index if not exists kw_tf_t_lv on private.kw_tf_t (level);

create or replace view private.kw_tf_src as
  select a.id, a.level, private.kw_topic(split_part(a.subj, ':', 1), qq.payload->>'isl', qq.lesson) as topic
  from private.arena_q a join public.questions qq on qq.id = a.id
  where split_part(a.subj, ':', 1) in ('isl','sol','hist','cont','art','sport') and not a.game
    and qq.options = '["صح","خطأ"]'::jsonb and coalesce(qq.payload->>'kind', '') = '' and qq.image is null;

insert into private.kw_tf_t (id, level, topic) select id, level, topic from private.kw_tf_src
  on conflict (id) do update set level = excluded.level, topic = excluded.topic;

create or replace function private.kw_pool_sync() returns trigger
language plpgsql security definer set search_path to 'private', 'public' as $function$
begin
  if tg_op = 'DELETE' then
    delete from private.kw_pool_t where id = old.id;
    delete from private.kw_tf_t where id = old.id;
    return old;
  end if;
  if new.curriculum_id is not null or new.owner_id is not null then
    if tg_op = 'UPDATE' then delete from private.kw_pool_t where id = new.id; delete from private.kw_tf_t where id = new.id; end if;
    return new;
  end if;
  delete from private.kw_pool_t where id = new.id;
  insert into private.kw_pool_t (id, level, topic)
    select id, level, topic from private.kw_pool_src where id = new.id;
  delete from private.kw_tf_t where id = new.id;
  if jsonb_array_length(new.options) = 2 then
    insert into private.kw_tf_t (id, level, topic)
      select id, level, topic from private.kw_tf_src where id = new.id;
  end if;
  return new;
end $function$;

create or replace function private.kw_pool_rebuild() returns integer
language plpgsql security definer set search_path to 'private', 'public' as $function$
declare n int;
begin
  delete from private.kw_pool_t t where not exists (select 1 from private.kw_pool_src s where s.id = t.id);
  insert into private.kw_pool_t (id, level, topic)
    select id, level, topic from private.kw_pool_src
  on conflict (id) do update set level = excluded.level, topic = excluded.topic
    where kw_pool_t.level is distinct from excluded.level or kw_pool_t.topic is distinct from excluded.topic;
  delete from private.kw_tf_t t where not exists (select 1 from private.kw_tf_src s where s.id = t.id);
  insert into private.kw_tf_t (id, level, topic)
    select id, level, topic from private.kw_tf_src
  on conflict (id) do update set level = excluded.level, topic = excluded.topic
    where kw_tf_t.level is distinct from excluded.level or kw_tf_t.topic is distinct from excluded.topic;
  select count(*) into n from private.kw_pool_t;
  return n;
end $function$;

alter table public.kw_queue add column if not exists tf boolean not null default false;

-- يختار أسئلة جولة السرعة ويخلط البدائل. مع p_tf يبدّل سؤالين بصح/خطأ (ليسا متتاليين ولا الأول ولا الأخير)
create or replace function private.kw_speed_qs(p_lv text, p_sids uuid[], p_tf boolean, out qids uuid[], out keys int[], out qj jsonb, out tfpos int[])
language plpgsql set search_path to '' as $function$
declare v_top text[]; v_rec uuid[]; a int; b int; p int; v_id uuid; q record; v_perm int[];
begin
  v_top := private.kw_rot(10);
  qids := private.kw_pick(p_lv, v_top, p_sids);
  if coalesce(array_length(qids, 1), 0) < 10 then raise exception 'no_questions'; end if;
  tfpos := '{}'; keys := '{}'; qj := '[]';
  if p_tf then
    a := 2 + floor(random() * 8)::int;
    loop b := 2 + floor(random() * 8)::int; exit when abs(a - b) >= 2; end loop;
    select coalesce(array_agg(distinct z.x), '{}') into v_rec from (
      select unnest(r.qids) x from (select k.qids from public.kw_runs k where k.student_id = any(coalesce(p_sids, '{}')) order by k.started_at desc limit 5 * greatest(1, coalesce(cardinality(p_sids), 0))) r) z;
    foreach p in array array[a, b] loop
      v_id := null;
      select t.id into v_id from private.kw_tf_t t where t.level = p_lv and not (t.id = any(qids))
        order by (t.id = any(v_rec)), (t.topic is distinct from v_top[p]), random() limit 1;
      if v_id is not null then qids[p] := v_id; tfpos := tfpos || p; end if;
    end loop;
  end if;
  for q in select qq.id, qq.body, qq.options, qq.correct_index from unnest(qids) with ordinality u(id, n) join public.questions qq on qq.id = u.id order by u.n loop
    if jsonb_array_length(q.options) = 2 then v_perm := array[0, 1];
    else select array_agg(x order by random()) into v_perm from generate_series(0, 3) x; end if;
    keys := keys || (array_position(v_perm, q.correct_index) - 1);
    qj := qj || jsonb_build_array(jsonb_build_object('b', q.body, 'o', (select jsonb_agg(q.options->w.pp order by w.kk) from unnest(v_perm) with ordinality w(pp, kk))));
  end loop;
end $function$;

drop function if exists public.kw_speed_start(uuid, uuid);
create or replace function public.kw_speed_start(p_token uuid, p_ticket uuid, p_tf boolean default false)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_sid uuid; tk public.pearl_tickets; c jsonb; v_lv text; v_q uuid[]; v_keys int[]; v_out jsonb; v_tf int[]; v_bot jsonb := '[]'; v_t numeric := 0; v_acc numeric; v_run uuid; i int := 0;
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid for update;
  if not found or tk.status <> 'open' then raise exception 'bad_ticket'; end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then raise exception 'used_ticket'; end if;
  c := private.pearl_kw_cfg()->tk.isl;
  if c->>'t' <> 'speed' then raise exception 'not_speed'; end if;
  v_lv := (array['easy','medium','hard'])[tk.isl % 3 + 1];
  v_acc := (array[0.78, 0.68, 0.58])[tk.isl % 3 + 1];
  select s.qids, s.keys, s.qj, s.tfpos into v_q, v_keys, v_out, v_tf from private.kw_speed_qs(v_lv, array[v_sid], coalesce(p_tf, false)) s;
  for i in 1..10 loop
    if i = any(v_tf) then v_t := v_t + round((2.0 + random() * 2.2)::numeric, 1);
    else v_t := v_t + round((3.4 + random() * 4.0)::numeric, 1); end if;
    exit when v_t > 60;
    v_bot := v_bot || jsonb_build_array(jsonb_build_object('t', v_t, 'ok', random() < v_acc + case when i = any(v_tf) then 0.12 else 0 end));
  end loop;
  insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot) values (v_sid, p_ticket, tk.isl, 'speed', v_q, v_keys, v_bot) returning id into v_run;
  return jsonb_build_object('run', v_run, 'q', v_out, 'k', (select jsonb_agg((k + 7 * n) % 4 order by n) from unnest(v_keys) with ordinality u(k, n)), 'bot', v_bot, 'secs', 60);
end $function$;
revoke all on function public.kw_speed_start(uuid, uuid, boolean) from public;
grant execute on function public.kw_speed_start(uuid, uuid, boolean) to anon, authenticated, service_role;

drop function if exists public.kw_seek(uuid, uuid);
create or replace function public.kw_seek(p_token uuid, p_ticket uuid, p_tf boolean default false)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare v_sid uuid; tk public.pearl_tickets; otk public.pearl_tickets; me public.kw_queue; o public.kw_queue; c jsonb; v_kind text; v_lv text; v_q uuid[]; v_keys int[] := '{}'; v_out jsonb := '[]'; v_tf int[];
  v_a uuid; v_b uuid; v_st timestamptz; v_lvl int; v_age numeric := 0; v_first int; s jsonb; v_now numeric := extract(epoch from clock_timestamp());
begin
  v_sid := private.student_from_token(p_token);
  select * into tk from public.pearl_tickets where id = p_ticket and student_id = v_sid;
  if not found or tk.status <> 'open' then raise exception 'bad_ticket'; end if;
  select * into me from public.kw_queue where student_id = v_sid for update;
  if found and me.run_id is not null then update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid; return private.kw_live_pl(me.run_id); end if;
  if exists (select 1 from public.kw_runs where ticket_id = p_ticket) then raise exception 'used_ticket'; end if;
  c := private.pearl_kw_cfg()->tk.isl; v_kind := c->>'t';
  if v_kind not in ('speed', 'grid', 'split') then raise exception 'bad_kind'; end if;
  v_lvl := private.pearl_lvl(v_sid);
  if me.student_id is not null and me.ticket_id = p_ticket then v_age := extract(epoch from now() - me.created_at); end if;
  for o in select * from public.kw_queue where isl = tk.isl and student_id <> v_sid and run_id is null and seen_at > now() - interval '5 seconds' and created_at > now() - interval '25 seconds'
      and abs(coalesce(lvl, v_lvl) - v_lvl) <= case when greatest(v_age, extract(epoch from now() - created_at)) < 5 then 5 when greatest(v_age, extract(epoch from now() - created_at)) < 10 then 15 else 1000 end
      order by abs(coalesce(lvl, v_lvl) - v_lvl), created_at for update skip locked loop
    select * into otk from public.pearl_tickets where id = o.ticket_id;
    if otk.status <> 'open' or exists (select 1 from public.kw_runs where ticket_id = o.ticket_id) then update public.kw_queue set seen_at = '-infinity' where student_id = o.student_id; continue; end if;
    v_st := now() + interval '4 seconds';
    if v_kind = 'speed' then
      v_lv := (array['easy','medium','hard'])[tk.isl % 3 + 1];
      select x.qids, x.keys, x.qj, x.tfpos into v_q, v_keys, v_out, v_tf from private.kw_speed_qs(v_lv, array[v_sid, o.student_id], coalesce(p_tf, false) and coalesce(o.tf, false)) x;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, qj) values (v_sid, p_ticket, tk.isl, 'speed', v_q, v_keys, '[]', v_st, true, v_out) returning id into v_a;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, qj, opp_run) values (o.student_id, o.ticket_id, tk.isl, 'speed', v_q, v_keys, '[]', v_st, true, v_out, v_a) returning id into v_b;
    else
      v_q := private.kw_lqids(v_kind, tk.isl);
      select array_agg(qq.correct_index order by u.n) into v_keys from unnest(v_q) with ordinality u(id, n) join public.questions qq on qq.id = u.id;
      v_first := 1 + (random() < 0.5)::int;
      if v_kind = 'grid' then
        s := jsonb_build_object('live', true, 'kind', 'grid', 'b', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'u', '[0,0,0,0,0,0,0,0,0]'::jsonb, 'c', '[30,30]'::jsonb, 'turn', v_first, 'ts', v_now + 4, 'p', -1,
          'top', (select jsonb_agg(p.topic order by u.n) from unnest(v_q[1:27]) with ordinality u(id, n) join private.kw_pool p on p.id = u.id where u.n % 3 = 1), 'first', v_first, 'log', '[]'::jsonb);
      else
        s := private.kw_lq(jsonb_build_object('live', true, 'kind', 'split', 'c', '[30,30]'::jsonb, 'turn', v_first, 'ts', v_now + 4, 'n', 0, 'first', v_first, 'log', '[]'::jsonb), v_q);
      end if;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live) values (v_sid, p_ticket, tk.isl, v_kind, v_q, v_keys, s, v_st, true) returning id into v_a;
      insert into public.kw_runs(student_id, ticket_id, isl, kind, qids, keys, bot, started_at, live, opp_run) values (o.student_id, o.ticket_id, tk.isl, v_kind, v_q, v_keys, jsonb_build_object('host', v_a, 'seat', 2), v_st, true, v_a) returning id into v_b;
    end if;
    update public.kw_runs set opp_run = v_b where id = v_a;
    update public.kw_queue set run_id = v_b where student_id = o.student_id;
    update public.kw_queue set run_id = null, seen_at = '-infinity' where student_id = v_sid;
    return private.kw_live_pl(v_a);
  end loop;
  insert into public.kw_queue(student_id, ticket_id, isl, lvl, tf) values (v_sid, p_ticket, tk.isl, v_lvl, coalesce(p_tf, false))
    on conflict (student_id) do update set seen_at = now(), isl = excluded.isl, lvl = excluded.lvl, tf = excluded.tf,
      created_at = case when public.kw_queue.ticket_id = excluded.ticket_id then public.kw_queue.created_at else now() end, ticket_id = excluded.ticket_id;
  return jsonb_build_object('wait', true);
end $function$;
revoke all on function public.kw_seek(uuid, uuid, boolean) from public;
grant execute on function public.kw_seek(uuid, uuid, boolean) to anon, authenticated, service_role;


-- فحص ذاتي قبل الحفظ: لو فشل أي شيء يتراجع الملف كله ولا يتغير شيء
do $t$
declare sid uuid := '8ebf5e26-7b71-40d1-8456-6700be310fbc'; tok uuid; tid uuid; r jsonb; i int; n2 int; nq int; ks int[]; err text := '';
begin
  begin
    insert into public.student_sessions(student_id) values (sid) returning token into tok;
    for i in 0..2 loop
      insert into public.pearl_tickets(student_id, isl, fee, prize, status) values (sid, i, 0, 0, 'open') returning id into tid;
      r := public.kw_speed_start(tok, tid, true);
      select keys into ks from public.kw_runs where ticket_id = tid;
      select count(*) filter (where jsonb_array_length(e->'o') = 2), count(*) into n2, nq from jsonb_array_elements(r->'q') e;
      if n2 <> 2 or nq <> 10 or array_length(ks, 1) <> 10 then err := err || format('isl%s tf=%s n=%s. ', i, n2, nq); end if;
      if exists (select 1 from jsonb_array_elements(r->'q') with ordinality x(e, n) where jsonb_array_length(e->'o') = 2 and (e->'o' <> '["صح","خطأ"]'::jsonb or ks[n] > 1 or n in (1, 10))) then err := err || format('isl%s bad tf. ', i); end if;
      insert into public.pearl_tickets(student_id, isl, fee, prize, status) values (sid, i, 0, 0, 'open') returning id into tid;
      r := public.kw_speed_start(tok, tid);
      select count(*) filter (where jsonb_array_length(e->'o') <> 4), count(*) into n2, nq from jsonb_array_elements(r->'q') e;
      if n2 <> 0 or nq <> 10 then err := err || format('isl%s old client got tf. ', i); end if;
    end loop;
    insert into public.pearl_tickets(student_id, isl, fee, prize, status) values (sid, 0, 0, 0, 'open') returning id into tid;
    r := public.kw_seek(tok, tid, true);
    if not coalesce((r->>'wait')::boolean, false) or not (select tf from public.kw_queue where student_id = sid) then err := err || 'seek. '; end if;
    raise exception 'tf_test_rollback';
  exception when others then
    if sqlerrm <> 'tf_test_rollback' then err := err || sqlerrm; end if;
  end;
  if err <> '' then raise exception 'kw_speed_tf self-test failed: %', err; end if;
end $t$;

notify pgrst, 'reload schema';
commit;
select count(*) as tf_questions from private.kw_tf_t;
