// Screenshots of the student screens + the three Kuwait challenges (vs the bot) on a small iPhone, a big iPhone and sideways.
// Spends pearls on «روبوت ثاني» (50 + 120 + 300), so it runs only with KW_SCREENS=1 (workflow kw-live.yml on beta).
const { test, expect } = require('@playwright/test');
const { STUDENT2, watchErrors, clearPopups } = require('./helpers');

test.describe.configure({ retries: 0 });
test.skip(!process.env.KW_SCREENS, 'screens test runs only with KW_SCREENS=1');
test.setTimeout(900000);

const VP = { se: { width: 375, height: 667 }, max: { width: 430, height: 932 }, land: { width: 667, height: 375 } };
const log = (...a) => console.log('[kw-screens]', ...a);

async function shots(page, name) {
  for (const [k, v] of Object.entries(VP)) {
    await page.setViewportSize(v); await page.waitForTimeout(700);
    await page.screenshot({ path: 'shots/' + name + '-' + k + '.jpg', type: 'jpeg', quality: 55 }).catch(e => log('shot fail', name, k, String(e).slice(0, 80)));
  }
  await page.setViewportSize(VP.se);
}
const click = (page, sel) => page.evaluate(sel => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }, sel);
const enter = (page, i) => page.evaluate(i => { document.querySelectorAll('.modal-back').forEach(e => e.remove()); const b = document.createElement('button'); b.dataset.act = 'pk-go'; b.dataset.i = i; b.hidden = true; document.body.appendChild(b); b.click(); setTimeout(() => b.remove(), 100); }, i);

async function step(page, kind) {
  return page.evaluate(kind => {
    const ov = document.getElementById('sp-ov'); if (!ov) return 'gone';
    if (ov.querySelector('.sp-res h3')) return 'res';
    if (ov.classList.contains('sp-sk')) return 'seek';
    const pick = sel => { const bs = [...ov.querySelectorAll(sel)].filter(b => !b.disabled && b.offsetParent); if (!bs.length) return 0; bs[Math.floor(Math.random() * bs.length)].click(); return 1; };
    if (kind === 'speed') return pick('[data-act="sp-a"]') ? 'a' : '';
    if (kind === 'split') return pick('[data-act="sm-a"]') ? 'a' : '';
    if (ov.classList.contains('gd-my') && !ov.querySelector('[data-act="gd-a"]')) return 'myturn';
    return pick('[data-act="gd-a"]') ? 'a' : '';
  }, kind).catch(() => '');
}

async function challenge(page, card, kind) {
  await enter(page, card);
  await page.waitForSelector('#sp-ov.sp-sk', { timeout: 20000 });
  await page.waitForTimeout(2500); await shots(page, kind + '-1search');
  await click(page, '#sp-skb'); // «العب مع خصم آلي الحين» shows after a few seconds
  await page.waitForFunction(() => { const o = document.getElementById('sp-ov'); return o && !o.classList.contains('sp-sk'); }, null, { timeout: 40000 });
  await page.waitForTimeout(3500);
  let n = 0, qShot = false, cShot = false; const t0 = Date.now();
  while (Date.now() - t0 < 200000) {
    let s = await step(page, kind);
    if (s === 'res' || s === 'gone') break;
    if (s === 'myturn') {
      if (!cShot) { cShot = true; await shots(page, kind + '-2board'); }
      await click(page, '#sp-ov .gd-c:not(.me):not(.op)'); await page.waitForTimeout(1500); s = 'a';
      if (!qShot) { qShot = true; await shots(page, kind + '-3question'); }
      await step(page, kind);
    } else if (s === 'a') {
      n++; if (n === 2 && !qShot && kind !== 'grid') { qShot = true; await page.waitForTimeout(900); await shots(page, kind + '-3question'); }
    }
    await page.waitForTimeout(s ? 900 : 300);
  }
  await page.waitForTimeout(2500); await shots(page, kind + '-4result');
  await click(page, '#sp-ov [data-act="sp-close"]'); await page.waitForTimeout(2500);
}

test('صور الشاشات: آيفون صغير وكبير وبالعرض', async ({ page }) => {
  const w = watchErrors(page);
  await page.setViewportSize(VP.se);
  await page.goto('/index.html#/c/' + STUDENT2.code);
  await page.waitForFunction(() => localStorage.getItem('mc_token') || sessionStorage.getItem('mc_token'), null, { timeout: 60000 });
  await page.waitForTimeout(3000); await clearPopups(page);
  await shots(page, 'a1-worlds');
  await click(page, '.ar-isl.wd-i[data-i="0"]'); await page.waitForTimeout(800); await click(page, '.ar-isl.wd-i[data-i="0"]');
  await page.waitForTimeout(2500); await clearPopups(page); await shots(page, 'a2-kuwait');
  await click(page, '#ar-orb .ar-isl.front'); await page.waitForTimeout(1500); await shots(page, 'a3-prices');
  await page.evaluate(() => document.querySelectorAll('.modal-back').forEach(e => e.remove()));
  for (const t of ['me', 'lb', 'bd']) {
    await click(page, '[data-act="s-tab"][data-t="' + t + '"]'); await page.waitForTimeout(2500); await clearPopups(page); await shots(page, 'b-' + t);
    await click(page, '[data-act="s-tab"][data-t="ar"]'); await page.waitForTimeout(1500);
  }
  for (const [card, kind] of [[0, 'speed'], [3, 'grid'], [6, 'split']]) { log(kind); await challenge(page, card, kind); }
  log('JS errors', JSON.stringify(w.errs));
});

async function resumeOne(page, card, kind) {
  await enter(page, card);
  await page.waitForSelector('#sp-ov.sp-sk', { timeout: 20000 }); await page.waitForTimeout(2500); await click(page, '#sp-skb');
  await page.waitForFunction(() => { const o = document.getElementById('sp-ov'); return o && !o.classList.contains('sp-sk'); }, null, { timeout: 40000 });
  await page.waitForTimeout(4500);
  let moves = 0; const t0 = Date.now();
  while (moves < 2 && Date.now() - t0 < 60000) { const s = await step(page, kind); if (s === 'myturn') { await click(page, '#sp-ov .gd-c:not(.me):not(.op)'); await page.waitForTimeout(1500); if (await step(page, kind) === 'a') moves++; } else if (s === 'a') moves++; else if (s === 'res') break; await page.waitForTimeout(900); }
  await shots(page, 'r-' + kind + '-1before');
  await page.reload(); await page.waitForTimeout(9000); await clearPopups(page).catch(() => {});
  const back = await page.evaluate(() => { const o = document.getElementById('sp-ov'); return o ? o.className : null; });
  log('resume', kind, 'overlay after reload =', back);
  await shots(page, 'r-' + kind + '-2back');
  let res = null; const t1 = Date.now();
  while (back && Date.now() - t1 < 150000) { const s = await step(page, kind); if (s === 'res') { res = await page.evaluate(() => document.querySelector('#sp-ov .sp-res h3').textContent); break; } if (s === 'gone') break;
    if (s === 'myturn') { await click(page, '#sp-ov .gd-c:not(.me):not(.op)'); await page.waitForTimeout(1500); await step(page, kind); } await page.waitForTimeout(900); }
  log('resume', kind, 'result after resume =', res);
  await shots(page, 'r-' + kind + '-3end');
  await click(page, '#sp-ov [data-act="sp-close"]'); await page.waitForTimeout(2000);
  return { back: !!back && /sp-ov/.test(back) && !/sp-sk/.test(back), res };
}

test('الرجعة وسط الجولة: يطلع من فيلكا وبوبيان (خصم آلي) ويرجع ويكمل', async ({ page }) => {
  const w = watchErrors(page);
  await page.setViewportSize(VP.se);
  await page.goto('/index.html#/c/' + STUDENT2.code);
  await page.waitForFunction(() => localStorage.getItem('mc_token') || sessionStorage.getItem('mc_token'), null, { timeout: 60000 });
  await page.waitForTimeout(3000); await clearPopups(page);
  const g = await resumeOne(page, 3, 'grid');
  const s = await resumeOne(page, 6, 'split');
  const q = await resumeOne(page, 0, 'speed');
  log('RESUME speed', JSON.stringify(q));
  expect.soft(q.back, 'قاروه رجعت بعد إعادة التحميل').toBe(true);
  expect.soft(!!q.res, 'قاروه وصلت للنتيجة').toBe(true);
  log('RESUME SUMMARY', JSON.stringify({ g, s }), 'JS errors', JSON.stringify(w.errs));
  expect.soft(g.back, 'فيلكا رجعت بعد إعادة التحميل').toBe(true);
  expect.soft(!!g.res, 'فيلكا وصلت للنتيجة').toBe(true);
  expect.soft(s.back, 'بوبيان رجعت بعد إعادة التحميل').toBe(true);
  expect.soft(!!s.res, 'بوبيان وصلت للنتيجة').toBe(true);
});
