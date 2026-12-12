const { test, expect } = require('@playwright/test');

test('Smart Class Builder creates an editable local proposal and applies it to Lotus', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const response = await page.goto('/studio/index.html?view=editor', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);
  await expect(page.locator('#v5-style')).toBeVisible();
  await page.locator('#v5-style').selectOption('mobility');
  await page.locator('#v4-duration').selectOption('30');
  await page.locator('#v4-goal').selectOption({ label: 'Movilidad' });
  await page.locator('[name="v5-exclude-pose"][value="cat"]').check();
  await page.locator('#v5-preferences').fill('Pause before standing.');
  await page.locator('[data-v5-build]').click();

  await expect(page.locator('.v5-proposal-row')).toHaveCount(3);
  await expect(page.locator('[data-v5-proposal]')).toContainText('Pause before standing.');
  await expect(page.locator('[data-v5-apply]')).toBeEnabled();
  await page.locator('#v5-style').selectOption('hatha');
  await expect(page.locator('[data-v5-apply]')).toBeDisabled();
  await page.locator('#v5-style').selectOption('mobility');
  await expect(page.locator('[data-v5-apply]')).toBeEnabled();
  const firstDuration = page.locator('.v5-proposal-row').first().getByRole('spinbutton');
  await firstDuration.fill('300');
  await firstDuration.dispatchEvent('change');
  await page.locator('[data-v5-apply]').click();

  await expect(page.locator('.sequence-item')).toHaveCount(3);
  await expect(page.locator('.sequence-item[data-pose-id="cat"]')).toHaveCount(0);
  await expect(page.locator('.sequence-item').first()).toHaveAttribute('data-pose-id', 'arrive');
  await expect(page.locator('.sequence-item').first().locator('.duration')).toHaveValue('300');
  await expect(page.locator('.sequence-item').first().locator('.sequence-notes')).toHaveValue('Instructor preference to review: Pause before standing.');
  await expect(page.locator('#v4-total')).toHaveText('25 min');
  await page.locator('#save-sequence').click();
  await expect(page.locator('#save-state')).toContainText('guardada');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.sequence-item')).toHaveCount(3);
  await expect(page.locator('.sequence-item').first().locator('.duration')).toHaveValue('300');
  await expect(page.locator('.sequence-item').first().locator('.sequence-notes')).toHaveValue('Instructor preference to review: Pause before standing.');
  await expect(page.locator('.sequence-item').first().locator('.v4-phase')).toHaveValue('Calentamiento');
  expect(errors).toEqual([]);
});
