-- additive (2026-12-10, Khalid proposal 2): push the admins when Kuwait-island rounds fail to start for several players.
-- Each failed start is refunded by public.pearl_void → pearl_log reason 'refund_failed_start'.
-- Alert when, in the last 15 minutes, there are >= 3 such refunds from >= 2 different players; at most one alert per hour.
create table if not exists private.kw_fail_alerts (at timestamptz primary key default now(), n int, players int);
create or replace function private.kw_fail_alert() returns trigger language plpgsql security definer set search_path to '' as $$
declare v_n int; v_p int; v_adm uuid[];
begin
  if new.reason <> 'refund_failed_start' then return new; end if;
  select count(*), count(distinct student_id) into v_n, v_p from public.pearl_log
    where reason = 'refund_failed_start' and created_at > now() - interval '15 minutes';
  if v_n < 3 or v_p < 2 then return new; end if;
  if exists (select 1 from private.kw_fail_alerts where at > now() - interval '1 hour') then return new; end if;
  insert into private.kw_fail_alerts(n, players) values (v_n, v_p);
  select array_agg(user_id) into v_adm from private.admins;
  if v_adm is not null then
    begin
      perform private.push_send(v_adm, null, '⚠️ جزر الكويت', v_n || ' جولات ما بدت لـ ' || v_p || ' لاعبين في آخر ربع ساعة (رجع لؤلؤهم)', 'kw-fail', false);
    exception when others then null; end;
  end if;
  return new;
end $$;
drop trigger if exists kw_fail_alert on public.pearl_log;
create trigger kw_fail_alert after insert on public.pearl_log for each row when (new.reason = 'refund_failed_start') execute function private.kw_fail_alert();
