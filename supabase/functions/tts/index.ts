// Read-aloud audio (Khalid 2026-12-03): renders queued private.tts_jobs with ElevenLabs into public bucket «qa» as <voice>/<h>.mp3.
// Called from SQL (private.tts_kick) with header x-cron; the API key is the function secret ELEVENLABS_API_KEY.
// Voice r = «عبدالرحمن» library voice, one voice for all students (Khalid 2026-12-17).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const VOICES: Record<string, string> = { g: "GufjDqLOetuECc8m38r3", b: "tzmJOQ58en3VtaVHoUAT", r: "KfYUTAF49N2CPU3iKuMi" };
// Per-voice reading settings; null = the voice's own saved settings (Khalid 2026-12-03 preferred the girl's design sample over a slower tuned take).
const SET: Record<string, Record<string, number | boolean> | null> = { GufjDqLOetuECc8m38r3: null, KfYUTAF49N2CPU3iKuMi: null };
const DEF = { stability: 0.6, similarity_boost: 0.8, speed: 0.9 };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  const { data: cfg } = await db.rpc("push_cfg_get");
  if (!cfg || req.headers.get("x-cron") !== cfg.cron) return json({ error: "forbidden" }, 403);
  const key = (Deno.env.get("ELEVENLABS_API_KEY") || "").trim().replace(/^["']|["']$/g, ""); if (!key) return json({ error: "no_key" }, 500);
  const body = await req.json().catch(() => ({}));
  const { data: jobs, error } = await db.rpc("tts_take", { p_n: Math.min(+body.n || 10, 40) });
  if (error) return json({ error: error.message }, 500);
  const out: unknown[] = [];
  for (const j of jobs || []) {
    let err: string | null = null;
    try {
      const v = VOICES[j.voice] || j.voice;
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v}?output_format=mp3_44100_64`, {
        method: "POST", headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({ text: j.txt, model_id: j.model, ...(v in SET ? (SET[v] ? { voice_settings: SET[v] } : {}) : { voice_settings: DEF }) }) });
      if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 200));
      const buf = new Uint8Array(await r.arrayBuffer());
      const up = await db.storage.from("qa").upload(`${j.voice}/${j.h}.mp3`, buf, { contentType: "audio/mpeg", upsert: true, cacheControl: "31536000" });
      if (up.error) throw new Error("upload " + up.error.message);
    } catch (e) { err = String((e as Error).message || e).slice(0, 300); }
    await db.rpc("tts_done", { p_h: j.h, p_voice: j.voice, p_err: err });
    out.push({ h: j.h, v: j.voice, err });
  }
  return json({ n: out.length, kl: key.length, sk: key.startsWith("sk_"), out });
});
