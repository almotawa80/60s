// Game Center account link for players without a class code (iPhone app only).
// The app sends Apple's identity signature; we verify it here, then call service-role RPCs (sql/game_center.sql).
// Body: { mode: "find" | "sync", token?: uuid, gc: { teamPlayerID, publicKeyUrl, signature, salt, timestamp, bundleId } }
//   find: is there an account linked to this Game Center player? → { found, token, code, name }
//   sync: link the signed-in solo account (token) if this Game Center player has none → { linked | other }
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { X509Certificate } from "npm:@peculiar/x509@1.12.3";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const BUNDLE = "com.beat60s.app";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

const certs = new Map<string, CryptoKey>();
async function keyFor(url: string) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !/(^|\.)apple\.com$/.test(u.hostname)) throw new Error("bad_key_url");
  if (certs.has(url)) return certs.get(url)!;
  const r = await fetch(url);
  if (!r.ok) throw new Error("key_fetch");
  const cert = new X509Certificate(new Uint8Array(await r.arrayBuffer()));
  const now = new Date();
  if (cert.notBefore > now || cert.notAfter < now) throw new Error("key_expired");
  const k = await cert.publicKey.export({ name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, ["verify"]);
  certs.set(url, k);
  return k;
}

async function verify(gc: any): Promise<string> {
  const id = String(gc?.teamPlayerID || "");
  if (!id || gc.bundleId !== BUNDLE) throw new Error("bad_gc");
  const ts = BigInt(String(gc.timestamp || "0"));
  if (Math.abs(Date.now() - Number(ts)) > 10 * 60e3) throw new Error("gc_old");
  const enc = new TextEncoder();
  const idB = enc.encode(id), bB = enc.encode(BUNDLE), salt = b64(gc.salt);
  const tsB = new Uint8Array(8);
  new DataView(tsB.buffer).setBigUint64(0, ts, false);
  const msg = new Uint8Array(idB.length + bB.length + 8 + salt.length);
  msg.set(idB, 0); msg.set(bB, idB.length); msg.set(tsB, idB.length + bB.length); msg.set(salt, idB.length + bB.length + 8);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", await keyFor(gc.publicKeyUrl), b64(gc.signature), msg);
  if (!ok) throw new Error("gc_sig");
  return id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json();
    const id = await verify(b.gc);
    const { data, error } = await db.rpc("gc_apply", { p_gc: id, p_mode: b.mode === "sync" ? "sync" : "find", p_token: b.token || null });
    if (error) throw new Error(error.message);
    return json(data);
  } catch (e) {
    console.warn("gc", (e as Error).message);
    return json({ _err: (e as Error).message }, 400);
  }
});
