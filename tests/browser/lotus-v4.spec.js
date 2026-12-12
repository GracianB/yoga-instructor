const { test, expect } = require('@playwright/test');

test('Lotus V4 funciona en el viewport solicitado', async ({ page }, testInfo) => {
  const consoleErrors = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => consoleErrors.push(error.message));

  const response = await page.goto('/studio/index.html?view=editor', { waitUntil: 'load' });
  expect(response?.status()).toBe(200);
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#lotus-v4-planner')).toBeAttached();
  await page.locator('#editor').evaluate(editor => {
    editor.hidden = false;
    editor.classList.add('active');
  });
  await expect(page.locator('#lotus-v4-planner')).toBeVisible();
  await expect(page.locator('#v4-duration')).toHaveValue('60');

  const cards = page.locator('.library-card');
  await expect(cards.first()).toBeVisible();
  await cards.nth(0).click();
  await cards.nth(1).click();
  await expect(page.locator('.sequence-item')).toHaveCount(2);
  await page.locator('.sequence-item').first().locator('.v4-phase').selectOption({ label: 'Calentamiento' });
  await page.locator('.sequence-item').nth(1).locator('.v4-phase').selectOption({ label: 'Relajación' });
  await page.locator('.duration').first().fill('60');
  await page.locator('.duration').nth(1).fill('60');
  await expect(page.locator('#v4-total')).toHaveText('2 min');

  await page.locator('#save-sequence').click();
  await expect(page.locator('#save-state')).toContainText('guardada', { timeout: 5000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lotus-v4-planner-meta') || '{}'))).toBeTruthy();

  await page.locator('#teach-sequence').click();
  await expect(page.locator('.v4-immersive')).toBeVisible();
  await expect(page.locator('[data-live-timer]')).toHaveText(/00:/);
  await page.locator('[data-pause]').click();
  await expect(page.locator('[data-pause]')).toHaveText('Reanudar');
  await page.locator('[data-pause]').click();
  await page.locator('[data-close]').click();
  await expect(page.locator('.v4-immersive')).toHaveCount(0);

  await page.screenshot({ path: `artifacts/lotus-v4/${testInfo.project.name}.png`, fullPage: true });
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([]);
});
