// Kuwait islands load test: N robot students (codes KL0001..) open the app, enter قاروه (speed) in the same seconds, look for a live opponent,
// play the full round (10 answers; a live match also polls the opponent like the app does) and settle. No browser: talks to the database API like the app.
// SHARD/SHARDS split the robots over several machines; every machine starts at the same clock boundary. Prints one JSON line «[kw-load] {...}» per machine.
const fs = require('fs'), path = require('path');
const cfg = fs.readFileSync(path.join(__dirname, '..', '..', 'config.js'), 'utf8');
const URL_ = cfg.match(/SUPABASE_URL:\s*"([^"]+)"/)[1], KEY = cfg.match(/SUPABASE_KEY:\s*"([^"]+)"/)[1];
const TOTAL = +(process.env.TOTAL || 20), SHARDS = +(process.env.SHARDS || 1), SHARD = +(process.env.SHARD || 0), SPREAD = +(process.env.SPREAD_SEC || 15) * 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms)), rnd = (a, b) => a + Math.random() * (b - a);
const M = {};
async function rpc(fn, args) { const m = M[fn] = M[fn] || { t: [], err: 0, msgs: {} }, t0 = performance.now();
  try { const r = await fetch(URL_ + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(30000) });
    const txt = await r.text(); m.t.push(performance.now() - t0);
    if (!r.ok) { let msg = txt.slice(0, 100); try { msg = JSON.parse(txt).message || msg; } catch (e) {} const er = new Error(msg); er.http = r.status; throw er; }
    const d = txt ? JSON.parse(txt) : null; if (d && d._err) throw new Error(d._err); return d;
  } catch (e) { m.err++; const k = String(e.http || e.name) + ' ' + String(e.message).slice(0, 70); m.msgs[k] = (m.msgs[k] || 0) + 1; throw e; } }
const soft = async (fn, args) => { try { return await rpc(fn, args); } catch (e) { return null; } };

async function robot(code, go) {
  const o = { code, stage: 'login' };
  try {
    await sleep(rnd(0, 30000));
    const lg = await rpc('student_login', { p_code: code }), tok = lg.token;
    o.stage = 'home'; const h = await rpc('pearl_home', { p_token: tok }); o.bal0 = h.bal;
    await sleep(Math.max(0, go - Date.now()) + rnd(0, SPREAD));
    o.stage = 'enter'; const e = await rpc('pearl_enter', { p_token: tok, p_isl: 0 }); if (!e.ok) throw new Error('enter ' + (e.err || '')); o.fee = e.fee; o.prize = e.prize;
    o.stage = 'seek'; let r = null; const t0 = Date.now();
    while (Date.now() - t0 < 15000) { const x = await soft('kw_seek', { p_token: tok, p_ticket: e.ticket, p_tf: true }); if (x && x.run) { r = x; break; } await sleep(1500); }
    if (!r) { const x = await soft('kw_leave', { p_token: tok }); if (x && x.run) r = x; }
    o.live = !!r; if (r) o.matchMs = Date.now() - t0;
    if (!r) { o.stage = 'start'; r = await rpc('kw_speed_start', { p_token: tok, p_ticket: e.ticket, p_tf: true }); }
    else await sleep(Math.max(1500, r.wait_ms || 0));
    o.stage = 'play'; const keys = r.k.map((x, n) => (((x - 7 * (n + 1)) % 4) + 4) % 4), ans = []; let t = 0, last = Date.now();
    for (let i = 0; i < 10; i++) { const th = rnd(2000, 4500); await sleep(th); t += th / 1000; const n = r.q[i].o.length;
      ans.push({ a: Math.random() < 0.7 ? keys[i] : (keys[i] + 1) % n, t: Math.round(t * 100) / 100 });
      if (o.live && Date.now() - last > 1000) { last = Date.now(); soft('kw_speed_tick', { p_token: tok, p_run: r.run, p_ans: ans }); } }
    o.stage = 'finish'; let f = null;
    if (o.live) { for (let k = 0; k < 50; k++) { f = await soft('kw_live_finish', { p_token: tok, p_run: r.run, p_ans: ans }); if (f && !f.wait) break; f = null; await sleep(1500); } }
    else for (let k = 0; k < 3 && !f; k++) f = await soft('kw_speed_finish', { p_token: tok, p_run: r.run, p_ans: ans });
    if (!f) throw new Error('no result');
    o.result = f.result; o.bal1 = f.bal; o.run = r.run;
    const want = o.bal0 - o.fee + (f.result === 'win' ? o.prize : f.result === 'draw' ? o.fee : 0); o.balOk = f.bal === want;
    o.stage = 'done';
  } catch (e) { o.err = String(e.message).slice(0, 90); }
  return o;
}

(async () => {
  const codes = []; for (let i = 1; i <= TOTAL; i++) if (i % SHARDS === SHARD % SHARDS) codes.push('KL' + String(i).padStart(4, '0'));
  const STEP_MS = 180000; let go = Math.ceil((Date.now() + 75000) / STEP_MS) * STEP_MS;          // same clock boundary on every machine
  console.log('[kw-load] shard', SHARD, '/', SHARDS, 'robots', codes.length, 'go at', new Date(go).toISOString());
  const R = await Promise.all(codes.map(c => robot(c, go)));
  const done = R.filter(o => o.stage === 'done'), q = (a, p) => a.length ? Math.round(a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))]) : 0;
  const stuck = {}; R.filter(o => o.err).forEach(o => { const k = o.stage + ': ' + o.err; stuck[k] = (stuck[k] || 0) + 1; });
  const rp = {}; for (const [f, m] of Object.entries(M)) rp[f] = { n: m.t.length + 0, err: m.err, p50: q(m.t, .5), p95: q(m.t, .95), max: q(m.t, 1), msgs: m.msgs };
  const out = { shard: SHARD, robots: codes.length, done: done.length, live: done.filter(o => o.live).length, bot: done.filter(o => !o.live).length,
    win: done.filter(o => o.result === 'win').length, lose: done.filter(o => o.result === 'lose').length, draw: done.filter(o => o.result === 'draw').length,
    balBad: done.filter(o => !o.balOk).length, match: { p50: q(done.filter(o => o.live).map(o => o.matchMs), .5), p95: q(done.filter(o => o.live).map(o => o.matchMs), .95) }, failed: stuck, rpc: rp };
  console.log('[kw-load] ' + JSON.stringify(out));
  if (done.length < codes.length * 0.98) process.exitCode = 1;
})();
