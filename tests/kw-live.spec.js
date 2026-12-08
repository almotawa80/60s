// Live Kuwait challenges: two test robots play each other on بوبيان (split), فيلكا (grid) and قاروه (speed), the second one on a slow network.
// Costs real pearls on the two test accounts, so it runs only when KW_LIVE=1 (workflow kw-live.yml on the beta branch), never in the main e2e run.
const { test, expect } = require('@playwright/test');
const { STUDENT, STUDENT2, watchErrors, clearPopups } = require('./helpers');

test.describe.configure({ retries: 0, mode: 'serial' });
test.skip(!process.env.KW_LIVE, 'live challenge test runs only with KW_LIVE=1');
test.setTimeout(900000);

const SLOW = { offline: false, latency: 450, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 200 * 1024 / 8 }; // ~ weak 3G
const log = (...a) => console.log('[kw-live]', ...a);

async function open(browser, who, slow) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const w = watchErrors(page);
  page.on('console', m => { if (m.type() === 'error') log(who.name, 'console:', m.text().slice(0, 200)); });
  const calls = []; page.on('request', r => { const m = r.url().match(/\/rpc\/([a-z_0-9]+)/); if (m && r.method() === 'POST') calls.push(m[1]); });
  let cdp = null;
  if (slow) { cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW); }
  await page.goto('/index.html#/c/' + who.code);
  await page.waitForFunction(() => localStorage.getItem('mc_token') || sessionStorage.getItem('mc_token'), null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  await clearPopups(page);
  return { ctx, page, w, cdp, who, calls };
}

const bal = p => p.page.evaluate(async () => { const c = window.APP_CONFIG, sb = window.__kwsb || (window.__kwsb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_KEY));
  const t = localStorage.getItem('mc_token') || sessionStorage.getItem('mc_token'); const { data, error } = await sb.rpc('pearl_home', { p_token: t }); if (error) throw new Error(error.message); return data && data.bal; });
const blip = async (p, ms) => { if (!p.cdp) return; await p.cdp.send('Network.emulateNetworkConditions', { ...SLOW, offline: true }); await p.page.waitForTimeout(ms); await p.cdp.send('Network.emulateNetworkConditions', SLOW); };

/** taps «العب» on price card i (same button the price sheet shows) */
const enter = (p, i) => p.page.evaluate(i => { document.querySelectorAll('.modal-back').forEach(e => e.remove()); const b = document.createElement('button'); b.dataset.act = 'pk-go'; b.dataset.i = i; b.hidden = true; document.body.appendChild(b); b.click(); setTimeout(() => b.remove(), 100); }, i);

/** one bot-like player loop: answers whatever is his to answer until the result card shows */
async function play(p, kind, maxMs, hooks) {
  const t0 = Date.now(); let moves = 0, lastLog = 0;
  while (Date.now() - t0 < maxMs) {
    const st = await p.page.evaluate(kind => {
      const ov = document.getElementById('sp-ov'); if (!ov) return { gone: 1 };
      const res = ov.querySelector('.sp-res h3'); if (res) return { res: res.textContent, sub: (ov.querySelector('.sp-res p') || {}).textContent || '' };
      if (ov.classList.contains('sp-sk')) return { seek: 1, h: (document.getElementById('sp-skh') || {}).textContent };
      const pick = sel => { const bs = [...ov.querySelectorAll(sel)].filter(b => !b.disabled && b.offsetParent); if (!bs.length) return null; const b = bs[Math.floor(Math.random() * bs.length)]; b.click(); return 1; };
      if (kind === 'speed') return { did: pick('[data-act="sp-a"]') ? 'a' : '' };
      if (kind === 'split') return { did: pick('[data-act="sm-a"]') ? 'a' : '' };
      if (pick('[data-act="gd-a"]')) return { did: 'a' };
      if (ov.classList.contains('gd-my') && pick('.gd-c:not(.me):not(.op)')) return { did: 'c' };
      return { did: '' };
    }, kind).catch(e => ({ err: String(e).slice(0, 120) }));
    if (st.res) return { ...st, moves, ms: Date.now() - t0 };
    if (st.gone) return { gone: 1, moves };
    if (st.did) { moves++; if (hooks && hooks.onMove) await hooks.onMove(moves); }
    if (Date.now() - lastLog > 10000) { lastLog = Date.now(); log(p.who.name, kind, JSON.stringify(st), 'moves', moves); }
    await p.page.waitForTimeout(st.did ? 700 + Math.random() * 900 : 300);
  }
  return { timeout: 1, moves };
}

const countBy = a => a.reduce((o, x) => (o[x] = (o[x] || 0) + 1, o), {});
const pairOk = (a, b) => (a === 'فزت!' && b === 'خسرت') || (a === 'خسرت' && b === 'فزت!') || (a === 'تعادل' && b === 'تعادل');

async function match(A, B, card, kind, label, hooks) {
  const ba = await bal(A), bb = await bal(B);
  const fee = [50, 100, 350, 120, 250, 400, 300, 550, 800][card];
  if (ba < fee || bb < fee) { test.info().annotations.push({ type: 'skipped', description: label + ': رصيد ما يكفي (' + ba + ' / ' + bb + ')' }); log(label, 'skip, balances', ba, bb); return null; }
  log(label, 'start, balances', ba, bb);
  A.calls.length = 0; B.calls.length = 0;
  await enter(A, card); await A.page.waitForTimeout(1500); await enter(B, card);
  // both must find each other (not the bot): the search screen shows the opponent, then the game
  await Promise.all([A, B].map(p => p.page.waitForFunction(() => { const o = document.getElementById('sp-ov'); return o && !o.classList.contains('sp-sk'); }, null, { timeout: 40000 })));

  const [ra, rb] = await Promise.all([play(A, kind, 200000, hooks && hooks.A), play(B, kind, 200000, hooks && hooks.B)]);
  log(label, 'results', JSON.stringify(ra), JSON.stringify(rb));
  const bot = { speed: 'kw_speed_start', grid: 'kw_grid_start', split: 'kw_split_start' }[kind];
  const live = [A, B].map(p => p.calls.includes('kw_seek') && !p.calls.includes(bot));
  log(label, 'rpc A', JSON.stringify(countBy(A.calls.splice(0))), 'rpc B', JSON.stringify(countBy(B.calls.splice(0))));
  await A.page.screenshot({ path: 'report/' + kind + '-A.png' }).catch(() => {});
  await B.page.screenshot({ path: 'report/' + kind + '-B.png' }).catch(() => {});
  await A.page.waitForTimeout(2500);
  const aa = await bal(A), ab = await bal(B);
  log(label, 'balances after', aa, ab);
  expect.soft(live, label + ': both on a real opponent (not the bot)').toEqual([true, true]);
  expect(ra.res && rb.res, label + ': both reached the result card').toBeTruthy();
  expect.soft(pairOk(ra.res, rb.res), label + ': results match (' + ra.res + ' / ' + rb.res + ')').toBe(true);
  // pearls: loser paid the fee only, winner got the prize, draw = fee back
  const prize = [70, 150, 550, 170, 400, 640, 450, 900, 1200][card]; // pearl_kw_cfg_prices_v2 (v1261)
  const exp = r => r === 'فزت!' ? prize - fee : r === 'تعادل' ? 0 : -fee;
  expect.soft([aa - ba, ab - bb], label + ': pearl changes').toEqual([exp(ra.res), exp(rb.res)]);
  // back to the islands for the next one
  for (const p of [A, B]) await p.page.evaluate(() => { const b = document.querySelector('#sp-ov [data-act="sp-close"]'); if (b) b.click(); });
  await A.page.waitForTimeout(2000);
  return { ra, rb };
}

test('تحديات الكويت أونلاين: روبوتين ضد بعض (الثاني نته ضعيف)', async ({ browser }) => {
  const A = await open(browser, STUDENT, false);
  const B = await open(browser, STUDENT2, true);
  const sum = {};
  // بوبيان first (most expensive), B drops offline for 2.5s once mid-game
  sum.split = await match(A, B, 6, 'split', 'بوبيان', { B: { onMove: async n => { if (n === 3) await blip(B, 2500); } } });
  sum.grid = await match(A, B, 3, 'grid', 'فيلكا', { B: { onMove: async n => { if (n === 2) await blip(B, 2500); } } });
  sum.speed = await match(A, B, 0, 'speed', 'قاروه');
  log('SUMMARY', JSON.stringify(sum));
  A.w.check(); B.w.check();
});
