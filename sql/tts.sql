-- Read-aloud for young students (Khalid 2026-12-03). Audio files live in public bucket «qa» at <voice>/<h>.mp3,
-- h = first 16 hex of sha1(display text). Jobs are queued here and the edge function «tts» (x-cron) renders them with ElevenLabs.
insert into storage.buckets (id, name, public) values ('qa', 'qa', true) on conflict (id) do nothing;
create table if not exists private.tts_jobs (
  h text not null, voice text not null, txt text not null, model text not null default 'eleven_multilingual_v2',
  status text not null default 'new', err text, chars int, created_at timestamptz default now(), done_at timestamptz,
  primary key (h, voice));
create or replace function public.tts_take(p_n int) returns setof private.tts_jobs language sql security definer set search_path = '' as $$
  update private.tts_jobs j set status = 'run' where (j.h, j.voice) in (select h, voice from private.tts_jobs where status = 'new' order by created_at limit p_n for update skip locked) returning j.*
$$;
create or replace function public.tts_done(p_h text, p_voice text, p_err text) returns void language sql security definer set search_path = '' as $$
  update private.tts_jobs set status = case when p_err is null then 'done' else 'err' end, err = p_err, done_at = now(), chars = length(txt) where h = p_h and voice = p_voice
$$;
revoke all on function public.tts_take(int) from public, anon, authenticated;
revoke all on function public.tts_done(text, text, text) from public, anon, authenticated;
grant execute on function public.tts_take(int) to service_role;
grant execute on function public.tts_done(text, text, text) to service_role;
create or replace function private.tts_kick(p_n int default 20) returns bigint language sql security definer set search_path = '' as $$
  select net.http_post(url := 'https://jrgbwgswjfkquhkebvae.supabase.co/functions/v1/tts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', (select cron_key from private.push_cfg where id = 1)),
    body := jsonb_build_object('n', p_n), timeout_milliseconds := 150000)
$$;
