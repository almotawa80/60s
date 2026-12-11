const { test, expect } = require('@playwright/test');
const { STUDENT, STUDENT2, CLASS, watchErrors, clearPopups, playRound } = require('./helpers');
// beta (no bottom tab bar for students, 2026-12-07): the app lands on the islands; the old tab bar stays in the page hidden, so tabs are opened through it
const signedIn = async page => { await page.waitForFunction(() => document.querySelector('#nb3:not([hidden])') || (document.querySelector('.s-nav') && document.querySelector('.s-nav').offsetParent), null, { timeout: 30000 }); };
const tab = async (page, t) => { await page.evaluate(t => { const b = document.querySelector('.s-nav [data-t="' + t + '"]'); if (b) b.click(); }, t); await page.waitForTimeout(1500); };


test('الطالب: يدخل بالرمز، يلعب تدريب، ويشوف النتيجة والتبويبات', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('/index.html#/s');
  await page.locator('[data-act="sl-code"]').click(); // v673: code boxes open from «عندي رمز من معلمي»
  await expect(page.locator('#code')).toBeVisible();
  await page.locator('#code').fill(STUDENT.code);
  await signedIn(page);
  await clearPopups(page);
  await tab(page, 'home'); await clearPopups(page);
  await expect(page.locator('#app')).toContainText(CLASS.name);

  // practice round (no points, always available)
  await page.locator('[data-act="s-start"][data-kind="practice"]').first().click();
  const n = await playRound(page);
  expect(n).toBeGreaterThan(0);
  await expect(page.locator('#bigpts, .res-h').first()).toBeVisible();

  // back home, then every tab renders something
  await page.goto('/index.html#/s'); await page.reload();
  await signedIn(page);
  await clearPopups(page);
  await tab(page, 'lb');
  await expect(page.locator('#app')).toContainText('روبوت');
  await clearPopups(page);
  await tab(page, 'bd');
  await expect(page.locator('.bg2').first()).toBeVisible();
  await clearPopups(page);
  await tab(page, 'me');
  await expect(page.locator('.s-me')).toContainText(STUDENT.name);

  // «تقريري»
  await page.locator('[data-act="s-rep-me"]').click();
  await expect(page.locator('.rp2-body')).toBeVisible();
  /* one fixed back button in the top bar since v1360 */
  await page.locator('#nb3 .nb3-bk').click();
  await expect(page.locator('.s-me')).toBeVisible();

  // character picker: sailors grid shows
  await page.locator('[data-act="s-av"]').click();
  /* full page «شخصياتي» since v1326 (no modal); back = the fixed top-bar button and returns to «أنا» */
  await expect(page.locator('#av2-grid .avt-g .avt').first()).toBeVisible();
  await page.locator('#nb3 .nb3-bk').click();
  await expect(page.locator('.s-me')).toBeVisible();
  w.check();
});

test('الطالب: جولة اليوم الرسمية (إذا ما لعب اليوم) وتنحسب له', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('/index.html#/c/' + STUDENT2.code);
  await signedIn(page);
  await clearPopups(page);
  await tab(page, 'home'); await clearPopups(page);
  const play = page.locator('[data-act="s-start"][data-kind="official"]');
  if (await play.count()) {
    await play.first().click();
    await playRound(page);
    await expect(page.locator('#bigpts, .res-h').first()).toBeVisible();
    await page.goto('/index.html#/s'); await page.reload();
    await signedIn(page);
    await clearPopups(page);
  }
  // after an official round today the big «العب» button is gone until tomorrow
  await tab(page, 'home'); await clearPopups(page);
  await expect(page.locator('.sp-play')).toHaveCount(0);
  w.check();
});

test('رابط الصف: يطلع أسماء الطلاب', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('/index.html#/j/' + CLASS.join);
  await expect(page.locator('#app')).toContainText(CLASS.name);
  w.check();
});

test('رمز غلط: رسالة خطأ واضحة بدون ما ينهار التطبيق', async ({ page }) => {
  const w = watchErrors(page);
  await page.goto('/index.html#/s');
  await page.locator('[data-act="sl-code"]').click();
  await page.locator('#code').fill('ZZZZ99');
  await expect(page.locator('#lerr')).not.toBeEmpty();
  await expect(page.locator('#code')).toBeVisible();
  w.check();
});
