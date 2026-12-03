-- Khalid 2026-12-03 «اي نعم كمل»: a player who played without a code and then joins a class on the same phone
-- can carry his progress (island level, points, rounds, character, stickers) into the class account instead of starting from zero.
-- The no-code account is folded into the class student and then removed, so the phone keeps one account.

create or replace function private.solo_merge(p_solo uuid, p_to uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.students; t public.students; a public.arena_players; b public.arena_players; v_gc text;
begin
  select * into s from public.students where id = p_solo for update;
  select * into t from public.students where id = p_to for update;
  if s.id is null or t.id is null or s.id = t.id or s.class_id is not null or t.class_id is null then return; end if;

  -- islands level / points: move the row, or add to the class student's if he already played the islands
  select * into a from public.arena_players where student_id = s.id;
  select * into b from public.arena_players where student_id = t.id;
  if a.student_id is not null then
    if b.student_id is null then update public.arena_players set student_id = t.id where student_id = s.id;
    else
      update public.arena_players set pts = b.pts + a.pts, wins = b.wins + a.wins, games = b.games + a.games,
             nick = coalesce(a.nick, b.nick), av = coalesce(b.av, a.av), updated_at = now() where student_id = t.id;
      delete from public.arena_players where student_id = s.id;
    end if;
  end if;
  update public.arena_rounds set student_id = t.id where student_id = s.id;
  update public.arena_dares  set student_id = t.id where student_id = s.id;
  delete from public.arena_queue where student_id = s.id;
  update public.push_subs set student_id = t.id where student_id = s.id;
  update public.ratings   set student_id = t.id where student_id = s.id;
  update public.student_boxes x set student_id = t.id where x.student_id = s.id
     and not exists (select 1 from public.student_boxes y where y.student_id = t.id and y.earned_on = x.earned_on);

  -- profile bits the class student doesn't have yet
  v_gc := s.gc_id;
  update public.students set gc_id = null where id = s.id;
  update public.students set
    avatar   = coalesce(t.avatar, s.avatar),
    gender   = coalesce(t.gender, s.gender),
    grade    = coalesce(t.grade, s.grade),
    district = coalesce(t.district, s.district),
    gc_id    = coalesce(t.gc_id, v_gc),
    stickers = (select coalesce(array_agg(distinct x), '{}') from unnest(coalesce(t.stickers, '{}') || coalesce(s.stickers, '{}')) x)
  where id = t.id;

  delete from public.students where id = s.id;  -- cascades its old sessions, messages, boxes left over
end $$;

-- same as student_join, plus p_solo = the no-code player's token on this phone (null = don't carry anything)
create or replace function public.student_join_solo(p_join text, p_name text, p_student uuid, p_device text, p_solo uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; v_solo uuid;
begin
  r := public.student_join(p_join, p_name, p_student, p_device);
  if r ? '_err' or p_solo is null then return r; end if;
  begin v_solo := private.student_from_token(p_solo); exception when others then v_solo := null; end;
  if v_solo is not null and exists (select 1 from public.students where id = v_solo and class_id is null) then
    perform private.solo_merge(v_solo, (r -> 'student' ->> 'id')::uuid);
    r := r || jsonb_build_object('merged', true);
  end if;
  return r;
end $$;

revoke all on function public.student_join_solo(text, text, uuid, text, uuid) from public;
grant execute on function public.student_join_solo(text, text, uuid, text, uuid) to anon, authenticated;
