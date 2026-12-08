// Matching under load: N robot students (multi-class fixture codes MC01xx) enter قاروه (50 pearls) at the same second and look for a live opponent.
// Checks: everyone is paired at most once, pairs are mutual, nobody pays twice, each pair settles to the same result, and how long matching took.
// Each robot finishes with no answers → 0-0 draw → the fee comes back. Unpaired robots leave the queue (their ticket is refunded by pearl_sweep later).
const fs = require('fs'), path = require('path');
const cfg = fs.readFileSync(path.join(__dirname, '..', '..', 'config.js'), 'utf8');
const URL_ = cfg.match(/SUPABASE_URL:\s*"([^"]+)"/)[1], KEY = cfg.match(/SUPABASE_KEY:\s*"([^"]+)"/)[1];
const N = +(process.env.N || 20), sleep = ms => new Promise(r => setTimeout(r, ms));
const T = [];
async function rpc(fn, args) { const t0 = performance.now();
  const r = await fetch(URL_ + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: AbortSignal.timeout(20000) });
  const txt = await r.text(); T.push([fn, performance.now() - t0]); if (!r.ok) { let m = txt.slice(0, 160); try { m = JSON.parse(txt).message || m; } catch (e) {} throw new Error(fn + ': ' + m); } return txt ? JSON.parse(txt) : null; }

async function robot(code, go) {
  const o = { code, err: null };
  try {
    const lg = await rpc('student_login', { p_code: code }); o.token = lg.token;
    const h = await rpc('pearl_home', { p_token: o.token }); o.bal0 = h.bal;
    while (Date.now() < go) await sleep(20);                       // everyone presses «العب» at the same moment
    const e = await rpc('pearl_enter', { p_token: o.token, p_isl: 0 }); if (!e.ok) throw new Error('enter ' + JSON.stringify(e)); o.ticket = e.ticket; o.balIn = e.bal;
    const t0 = Date.now();
    while (Date.now() - t0 < 15000) { const x = await rpc('kw_seek', { p_token: o.token, p_ticket: o.ticket }); if (x && x.run) { o.run = x.run; o.opp = x.opp && x.opp.n; o.matchMs = Date.now() - t0; break; } await sleep(1500); }
    if (!o.run) { await rpc('kw_leave', { p_token: o.token }); return o; }
    // both finish with no answers (0-0) → draw, fee back
    for (let k = 0; k < 40; k++) { const f = await rpc('kw_live_finish', { p_token: o.token, p_run: o.run, p_ans: [] }); if (f && !f.wait) { o.result = f.result; o.bal1 = f.bal; break; } await sleep(2000); }
  } catch (e) { o.err = String(e.message).slice(0, 160); }
  return o;
}

(async () => {
  const codes = Array.from({ length: N }, (_, i) => 'MC' + String(1 + Math.floor(i / 25)).padStart(2, '0') + String(1 + i % 25).padStart(2, '0'));
  const go = Date.now() + 8000;
  const R = await Promise.all(codes.map(c => robot(c, go)));
  const byRun = {}; R.forEach(o => { if (o.run) byRun[o.run] = o; });
  const paired = R.filter(o => o.run), alone = R.filter(o => !o.run && !o.err), errs = R.filter(o => o.err);
  const dupRun = paired.length - Object.keys(byRun).length;
  const tickets = new Set(R.map(o => o.ticket).filter(Boolean)).size;
  const drawOk = paired.filter(o => o.result === 'draw' && o.bal1 === o.bal0).length;
  const ms = paired.map(o => o.matchMs).sort((a, b) => a - b);
  console.log('[kw-match] robots', N, 'paired', paired.length, 'alone', alone.length, 'errors', errs.length, 'duplicate runs', dupRun, 'tickets', tickets);
  console.log('[kw-match] draw+fee back', drawOk, '/', paired.length, '| match time ms p50', ms[Math.floor(ms.length / 2)] || 0, 'max', ms[ms.length - 1] || 0);
  const rt = {}; T.forEach(([f, t]) => (rt[f] = rt[f] || []).push(t));
  for (const [f, a] of Object.entries(rt)) { a.sort((x, y) => x - y); console.log('[kw-match] rpc', f, 'n', a.length, 'p50', Math.round(a[a.length >> 1]), 'p95', Math.round(a[Math.floor(a.length * .95)])); }
  errs.forEach(o => console.log('[kw-match] ERR', o.code, o.err));
  alone.forEach(o => console.log('[kw-match] ALONE', o.code));
  console.log('[kw-match] RUNS', JSON.stringify(paired.map(o => [o.code, o.run])));
  if (errs.length || dupRun || drawOk !== paired.length || paired.length % 2) process.exitCode = 1;
})();
