const { test, expect } = require('@playwright/test');

test('Lotus V4 funciona en el viewport solicitado', async ({ page }, testInfo) => {
  const consoleErrors = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => consoleErrors.push(error.message));

  const response = await page.goto('/studio/index.html?view=editor', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);
  await expect(page.locator('#lotus-v4-planner')).toBeAttached();
  await expect(page.locator('#editor')).toBeVisible();
  await expect(page.locator('#lotus-v4-planner')).toBeVisible();
  await expect(page.locator('#v5-flow-review')).toBeVisible();
  await expect(page.locator('#v4-duration')).toHaveValue('60');

  const cards = page.locator('.library-card');
  await expect(cards.first()).toBeVisible();
  await cards.nth(0).click();
  await cards.nth(1).click();
  await expect(page.locator('.sequence-item')).toHaveCount(2);
  await expect(page.locator('[data-flow-metrics]')).toContainText('Tiempo planificado');
  const firstPose = await page.locator('.sequence-item').first().locator('strong').innerText();
  await page.locator('.sequence-item').first().getByRole('button', { name: 'Bajar' }).click();
  await expect(page.locator('.sequence-item').nth(1).locator('strong')).toHaveText(firstPose);
  await page.locator('.sequence-item').first().locator('.v4-phase').selectOption({ label: 'Calentamiento' });
  await page.locator('.sequence-item').nth(1).locator('.v4-phase').selectOption({ label: 'Relajación' });
  await page.locator('.duration').first().fill('60');
  await page.locator('.duration').nth(1).fill('60');
  await expect(page.locator('#v4-total')).toHaveText('2 min');
  await expect(page.locator('[data-flow-recommendations]')).toContainText('El tiempo se aleja del objetivo');
  await expect(page.locator('[data-flow-intensity] .v5-intensity-bar')).toHaveCount(2);

  await page.locator('#save-sequence').click();
  await expect(page.locator('#save-state')).toContainText(/guardado localmente|saved locally/i, { timeout: 5000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lotus-v4-planner-meta') || '{}'))).toBeTruthy();
  await page.locator('#v4-duration').selectOption('45');
  await page.locator('#v4-intensity').selectOption({ label: 'Dinámica' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#editor')).toBeVisible();
  await expect(page.locator('.sequence-item')).toHaveCount(2);
  await expect(page.locator('.sequence-item').nth(1).locator('strong')).toHaveText(firstPose);
  await expect(page.locator('#v4-duration')).toHaveValue('45');
  await expect(page.locator('#v4-intensity')).toHaveValue('Dinámica');
  await expect(page.locator('.sequence-item').first().locator('.v4-phase')).toHaveValue('Calentamiento');
  await expect(page.locator('.sequence-item').nth(1).locator('.v4-phase')).toHaveValue('Relajación');

  await page.locator('#teach-sequence').click();
  await expect(page.locator('.v4-immersive')).toBeVisible();
  await expect(page.locator('[data-live-timer]')).toHaveText('01:00');
  await expect(page.locator('[data-pause]')).toHaveText('Comenzar');
  await page.locator('[data-pause]').click();
  await expect(page.locator('[data-pause]')).toHaveText('Pausar');
  await page.locator('[data-pause]').click();
  await expect(page.locator('[data-pause]')).toHaveText('Comenzar');
  await page.locator('[data-close]').click();
  await expect(page.locator('.v4-immersive')).toHaveCount(0);

  await page.screenshot({ path: `artifacts/lotus-v4/${testInfo.project.name}.png`, fullPage: true });
  expect(consoleErrors, consoleErrors.join('\n')).toEqual([]);
});
