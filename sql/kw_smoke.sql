-- additive (2026-12-10, Khalid proposal 5): every 20 minutes the server itself starts all 9 Kuwait-island rounds
-- for the test student «روبوت أول» inside a rolled-back block (no pearls, no rows kept) and pushes the admins
-- if any start fails or takes over 2.5 s (the anon limit is 3 s). Results kept in private.kw_smoke_log (last 7 days).
create table if not exists private.kw_smoke_log (at timestamptz primary key default clock_timestamp(), ok boolean, res text);
create or replace function private.kw_smoke() returns text language plpgsql security definer set search_path to '' as $$
declare sid uuid := '8ebf5e26-7b71-40d1-8456-6700be310fbc'; tok uuid; tid uuid; t0 timestamptz; ms int;
  res text := ''; bad text := ''; i int; fn text; adm uuid[];
begin
  for i in 0..8 loop
    fn := case private.pearl_kw_cfg()->i->>'t' when 'speed' then 'kw_speed_start' when 'grid' then 'kw_grid_start' else 'kw_split_start' end;
    begin
      insert into public.student_sessions(student_id) values (sid) returning token into tok;
      insert into public.pearl_tickets(student_id, isl, fee, prize, status) values (sid, i, 0, 0, 'open') returning id into tid;
      t0 := clock_timestamp();
      execute format('select public.%I($1,$2)', fn) using tok, tid;
      ms := round(extract(epoch from clock_timestamp() - t0) * 1000);
      res := res || i || ':' || ms || ' ';
      if ms > 2500 then bad := bad || 'جزيرة ' || i || ' بطيئة ' || ms || 'ms. '; end if;
      raise exception 'smoke_rollback';
    exception when others then
      if sqlerrm <> 'smoke_rollback' then res := res || i || ':ERR '; bad := bad || 'جزيرة ' || i || ': ' || left(sqlerrm, 50) || '. '; end if;
    end;
  end loop;
  insert into private.kw_smoke_log(ok, res) values (bad = '', res || bad);
  delete from private.kw_smoke_log where at < now() - interval '7 days';
  if bad <> '' and not exists (select 1 from private.kw_fail_alerts where at > now() - interval '1 hour') then
    insert into private.kw_fail_alerts(n, players) values (0, 0);
    select array_agg(user_id) into adm from private.admins;
    if adm is not null then
      begin perform private.push_send(adm, null, '⚠️ فحص جزر الكويت', left(bad, 180), 'kw-smoke', false); exception when others then null; end;
    end if;
  end if;
  return res || bad;
end $$;
select cron.unschedule('kw-smoke') where exists (select 1 from cron.job where jobname = 'kw-smoke');
select cron.schedule('kw-smoke', '*/20 * * * *', $$select private.kw_smoke()$$);
