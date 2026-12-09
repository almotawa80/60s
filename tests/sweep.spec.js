// Code-cleanup safety net (Khalid 2026-12-09 «نظف الكود»): walks the student side by pressing every safe button,
// visits the teacher pages, and prints into the log:
//   SHOT <name>.jpg <base64>   screenshots (main screens at 3 sizes, deeper ones at 390)
//   JSERR <screen> <message>   any JS error / console error, with the screen it happened on
//   COV <base64 gzip json>     which CSS rules and JS functions actually ran (to find dead code)
// Runs only with SWEEP=1 (workflow sweep.yml on beta). Reads only: buttons that delete, send, buy, save or play for pearls are skipped.
const { test } = require('@playwright/test');
const fs = require('fs'), zlib = require('zlib');
const { STUDENT, CLASS, clearPopups } = require('./helpers');

test.describe.configure({ retries: 0 });
test.skip(!process.env.SWEEP, 'sweep runs only with SWEEP=1');
test.setTimeout(1800000);

const VP = { p: { width: 390, height: 844 }, s: { width: 453, height: 667 }, l: { width: 844, height: 390 } };
const SKIP = /^stp-|ar-pf-|grade|gr-|del|trash|remove|logout|out-ask|switch|send|buy|pay|pk-go|ar-play|s-start|share|wa|copy|paste|save|push|notif|teacher|quit|leave|rate|feedback|fb-|sec-|install|store|dare|boss|^sp-|^gd-|^sm-|^kw-|shop|gift|s-box|s-avs|s-av-set|mute|mu$|music|sound|fx|lang|join|code|sl-|login|reset|restore|probe|admin|print|pdf|xl|excel|upload|-file|file-|pic|cam|ocr|import|publish|end|stop|pause|resume|archive|approve|reject|kick|move/;
fs.mkdirSync('shots', { recursive: true });
const errs = [];
let shotN = 0;
const slug = s => String(s).replace(/[^\w-]+/g, '_').slice(0, 60);

async function snap(page, name, all) {
  const sizes = all ? Object.entries(VP) : [['p', VP.p]];
  for (const [k, v] of sizes) {
    await page.setViewportSize(v); await page.waitForTimeout(600);
    await page.screenshot({ path: 'shots/' + String(++shotN).padStart(3, '0') + '-' + slug(name) + '-' + k + '.jpg', type: 'jpeg', quality: 50 }).catch(() => {});
  }
  await page.setViewportSize(VP.p); await page.waitForTimeout(300);
}
const sig = page => page.evaluate(() => {
  const m = [...document.querySelectorAll('.modal-back, #sp-ov, .bg2-back')].length;
  const acts = [...new Set([...document.querySelectorAll('[data-act]')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.height; }).map(b => b.dataset.act))].sort().join(',');
  let h = 0; for (let i = 0; i < acts.length; i++) h = (h * 31 + acts.charCodeAt(i)) | 0;
  return location.hash.replace(/[A-Z0-9]{6}$/, '') + '|' + m + '|' + (h >>> 0).toString(36);
}).catch(() => 'x');
const buttons = page => page.evaluate(skip => {
  const re = new RegExp(skip); const out = [], seen = new Set();
  for (const b of document.querySelectorAll('[data-act]')) {
    const r = b.getBoundingClientRect(); if (!r.width || !r.height || b.disabled || b.closest('[hidden]')) continue;
    const act = b.dataset.act; if (re.test(act)) continue;
    const ds = Object.assign({}, b.dataset); const key = JSON.stringify(ds);
    if (seen.has(key)) continue; seen.add(key); out.push({ ds, txt: (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 24) });
  }
  return out;
}, SKIP.source);
const press = (page, d) => page.evaluate(ds => {
  const all = [...document.querySelectorAll('[data-act="' + ds.act + '"]')].filter(b => JSON.stringify(Object.assign({}, b.dataset)) === JSON.stringify(ds));
  const b = all.find(x => x.getBoundingClientRect().width) || all[0]; if (!b) return false; b.click(); return true;
}, d.ds);

async function covDump(page, tag) {
  const css = await page.coverage.stopCSSCoverage(), js = await page.coverage.stopJSCoverage();
  const out = { tag, css: [], js: [] };
  for (const c of css) if (/style\.css/.test(c.url)) out.css.push(...c.ranges.map(r => [r.start, r.end]));
  for (const j of js) if (/app\.js/.test(j.url)) for (const f of j.functions) if (f.functionName && f.ranges[0] && f.ranges[0].count > 0) out.js.push(f.functionName);
  out.js = [...new Set(out.js)];
  console.log('COV ' + tag + ' ' + zlib.gzipSync(JSON.stringify(out)).toString('base64'));
}

test('sweep: student', async ({ page }) => {
  let cur = 'start';
  page.on('pageerror', e => errs.push(cur + ' :: ' + String(e && e.message || e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::|404/.test(m.text())) errs.push(cur + ' :: console :: ' + m.text().slice(0, 200)); });
  await page.coverage.startCSSCoverage({ resetOnNavigation: false });
  await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousFunctions: false });
  const home = async () => { for (let k = 0; k < 2; k++) { try { return await home1(); } catch (e) { console.log('[sweep] home retry', String(e).slice(0, 80)); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }).catch(() => {}); } } throw new Error('cannot get back home'); };
  const home1 = async () => {
    await page.goto('/index.html#/s'); await page.reload(); await page.waitForTimeout(2500);
    if (await page.locator('[data-act="sl-code"]').count()) { await page.locator('[data-act="sl-code"]').click(); await page.locator('#code').fill(STUDENT.code); }
    await page.waitForFunction(() => document.querySelector('#nb3:not([hidden])') || document.querySelector('.s-nav'), null, { timeout: 30000 });
    await clearPopups(page); await page.waitForTimeout(1500);
  };
  await home();
  const root = await sig(page); const seen = new Set([root]);
  await snap(page, 'home', true);
  const queue = [[]]; let clicks = 0; const t0 = Date.now();
  try {
  while (queue.length && clicks < 420 && Date.now() - t0 < 1500000) {
    const path = queue.shift();
    await home(); let ok = true;
    for (const d of path) { ok = await press(page, d); await page.waitForTimeout(1400); if (!ok) break; }
    if (!ok) continue;
    const here = await sig(page); cur = here;
    const bs = await buttons(page);
    for (const d of bs) {
      if (clicks >= 420) break;
      const before = await sig(page); if (before !== here) { await home(); for (const p of path) { await press(page, p); await page.waitForTimeout(1400); } }
      clicks++; cur = here + ' > ' + d.ds.act;
      if (!(await press(page, d))) continue;
      await page.waitForTimeout(1500);
      const s = await sig(page);
      if (!seen.has(s)) { seen.add(s); const name = [...path, d].map(x => x.ds.act + (x.ds.t || x.ds.i || x.ds.k || '')).join('~'); console.log('[sweep] new screen', name, '=>', s); await snap(page, name, path.length === 0); if (path.length < 3) queue.push([...path, d]); }
      if ((await sig(page)) !== here) { await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(300); }
    }
  }
  } catch (e) { console.log('[sweep] crawl stopped:', String(e).slice(0, 120)); }
  console.log('[sweep] student screens', seen.size, 'clicks', clicks);
  await covDump(page, 'student');
});

test('sweep: teacher', async ({ page }) => {
  const EMAIL = process.env.E2E_EMAIL, PASS = process.env.E2E_PASS; if (!EMAIL || !PASS) return;
  let cur = 't-login';
  page.on('pageerror', e => errs.push(cur + ' :: ' + String(e && e.message || e).slice(0, 200)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::|404/.test(m.text())) errs.push(cur + ' :: console :: ' + m.text().slice(0, 200)); });
  await page.coverage.startCSSCoverage({ resetOnNavigation: false });
  await page.coverage.startJSCoverage({ resetOnNavigation: false, reportAnonymousFunctions: false });
  await page.addInitScript(() => { try { localStorage.setItem('mc_tpush_ask2', '1'); } catch (e) {} });
  await page.goto('/index.html#/t'); await page.waitForTimeout(1500); await snap(page, 't-login', true);
  await page.locator('#a-email').fill(EMAIL); await page.locator('#a-pw').fill(PASS);
  await page.locator('form[data-form="t-auth"] button[type=submit]').click();
  await page.locator('.t-nav').waitFor({ timeout: 30000 }); await page.waitForTimeout(2000);
  cur = 't-home'; await snap(page, 't-home', true);
  const card = page.locator('a.hc', { hasText: CLASS.challenge }).first();
  if (await card.count()) { await card.click(); await page.waitForTimeout(2000); cur = 't-challenge'; await snap(page, 't-challenge', true); }
  for (const [h, n] of [['#/t/classes', 't-classes'], ['#/t/questions', 't-questions'], ['#/t/settings', 't-settings'], ['#/t/new', 't-new'], ['#/t/comps', 't-comps']]) {
    cur = n; await page.locator('.t-nav a[href="' + h + '"]').click().catch(() => page.evaluate(h => { location.hash = h; }, h)); await page.waitForTimeout(2200); await snap(page, n, true);
    if (n === 't-classes') { const tile = page.locator('[data-act="c-open"]', { hasText: CLASS.name }).first(); if (await tile.count()) { await tile.click(); await page.waitForTimeout(2000); cur = 't-class'; await snap(page, 't-class', true); } }
    if (n === 't-questions') { const sb = page.locator('.q5-sb').first(); if (await sb.count()) { await sb.click(); await page.waitForTimeout(1800); cur = 't-subject-sheet'; await snap(page, 't-subject-sheet', false); } }
  }
  await covDump(page, 'teacher');
});

test.afterAll(async () => {
  for (const e of errs) console.log('JSERR ' + e);
  console.log('[sweep] js errors', errs.length);
});
