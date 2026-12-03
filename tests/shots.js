const { test } = require('@playwright/test');
const { STUDENT, CLASS, clearPopups } = require('./helpers');
const fs = require('fs'); fs.mkdirSync('shots', { recursive: true });
let n = 0;
async function shot(page, name){ n++; await page.waitForTimeout(700); await page.screenshot({ path: `shots/${String(n).padStart(2, '0')}-${name}.png` }).catch(() => {}); }
async function step(name, fn){ try { await fn(); } catch(e){ console.log('step failed:', name, String(e).slice(0, 200)); } }

test('student screens', async ({ page, browser }) => {
  await page.goto('/index.html#/s');
  await shot(page, 'first-screen');
  await step('code', async () => { await page.locator('[data-act="sl-code"]').click(); await shot(page, 'code-entry');
    await page.locator('#code').fill(STUDENT.code); await page.locator('.s-nav').waitFor(); await page.waitForTimeout(1500); await shot(page, 'home-with-popups'); });
  await clearPopups(page); await shot(page, 'home');
  await step('round', async () => {
    await page.locator('[data-act="s-start"][data-kind="practice"]').first().click();
    await page.waitForTimeout(400); await shot(page, 'countdown');
    await page.locator('.opt[data-act="s-answer"]:not([disabled]), .opts.ord .opt').first().waitFor({ timeout: 20000 }); await shot(page, 'question');
    for (let i = 0; i < 8; i++) {
      if (await page.locator('#bigpts, .res-h').count()) break;
      const o = page.locator('.opt[data-act="s-answer"]:not([disabled])');
      const ord = page.locator('.opts.ord .opt:not([disabled])');
      if (await ord.count()) { const k = await ord.count(); for (let j = 0; j < k; j++) await ord.nth(j).click().catch(() => {}); }
      else if (await o.count()) await o.nth(i % 2).click().catch(() => {});
      else { await page.waitForTimeout(600); continue; }
      await page.waitForTimeout(500); await shot(page, 'answer-' + (i + 1));
      await page.waitForTimeout(2600);
    }
    await page.locator('#bigpts, .res-h').first().waitFor({ timeout: 60000 }); await shot(page, 'result');
    await page.waitForTimeout(2500); await shot(page, 'result-after-anim');
    const rv = page.locator('.rv2-fold, details').first(); if (await rv.count()) { await rv.click().catch(() => {}); await shot(page, 'result-mistakes'); }
  });
  await page.goto('/index.html#/s'); await page.reload(); await page.locator('.s-nav').waitFor(); await clearPopups(page);
  for (const [t, nm] of [['lb', 'leaderboard'], ['bd', 'badges'], ['ar', 'worlds'], ['me', 'me']]) await step(nm, async () => { await page.locator(`.s-nav [data-t="${t}"]`).click(); await page.waitForTimeout(1200); await clearPopups(page); await shot(page, nm); });
  await step('report', async () => { await page.locator('[data-act="s-rep-me"]').click(); await shot(page, 'report'); await page.locator('.rp2-top .s-back').click(); });
  await step('avatar', async () => { await page.locator('[data-act="s-av"]').first().click(); await shot(page, 'character-picker'); await page.locator('[data-act="close-modal"]').first().click(); });
  await step('bell', async () => { await page.goto('/index.html#/s'); await page.reload(); await page.locator('.s-nav').waitFor(); await clearPopups(page); const b = page.locator('[data-act="s-bell"], [data-act="s-msgs"], .s-bell').first(); if (await b.count()) { await b.click(); await shot(page, 'messages'); } });
  await step('join', async () => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'ar-KW', serviceWorkers: 'block' });
    const p = await ctx.newPage(); await p.goto('/index.html#/j/' + CLASS.join); await p.waitForTimeout(2500); await shot(p, 'join-pick-name');
    const f = p.locator('[data-act="jn-form"]'); if (await f.count()) { await f.click(); await shot(p, 'join-type-name'); } await ctx.close(); });
});
