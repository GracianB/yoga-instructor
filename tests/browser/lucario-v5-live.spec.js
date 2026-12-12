const { test, expect } = require('@playwright/test');

test('Live Instructor uses a session snapshot, adjusts its timer and resumes without changing saved class data', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/studio/index.html#editor', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#lotus-v4-planner')).toBeVisible();
  await page.locator('.library-card[data-pose-id="arrive"]').click();
  await page.locator('.library-card[data-pose-id="cat"]').click();
  await page.locator('.sequence-item').nth(0).locator('.duration').fill('35');
  await page.locator('.sequence-item').nth(0).locator('.duration').dispatchEvent('change');
  await page.locator('.sequence-item').nth(0).locator('.sequence-notes').fill('Private cue for this group');
  await page.locator('.sequence-item').nth(0).locator('.sequence-notes').dispatchEvent('change');
  await page.locator('#save-sequence').click();
  await expect(page.locator('#save-state')).toContainText(/guardad[oa] localmente/i);
  const savedBefore = await page.locator('.sequence-item .duration').evaluateAll(nodes => nodes.map(node => Number(node.value)));

  await page.locator('#teach-sequence').click();
  await expect(page.locator('.v4-immersive')).toBeVisible();
  await expect(page.locator('[data-live-title]')).toContainText('Comfortable seat');
  await expect(page.locator('.v4-live-note')).toContainText('Private cue for this group');
  await expect(page.locator('[data-live-timer]')).toHaveText('00:35');
  await page.locator('[data-add]').click();
  await expect(page.locator('[data-live-timer]')).toHaveText('01:05');
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-live-title]')).toContainText('Cat and cow');
  await page.locator('[data-close]').click();
  await expect(page.locator('.v4-immersive')).toHaveCount(0);
  const savedAfterLive = await page.locator('.sequence-item .duration').evaluateAll(nodes => nodes.map(node => Number(node.value)));
  expect(savedAfterLive).toEqual(savedBefore);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-live-recovery]')).toBeVisible();
  await page.locator('[data-live-recovery]').click();
  await expect(page.locator('.v4-immersive')).toBeVisible();
  await expect(page.locator('[data-live-title]')).toContainText('Cat and cow');
  await expect(page.locator('[data-pause]')).toHaveText('Reanudar');
  await page.locator('[data-close]').click();
  const savedAfterResume = await page.locator('.sequence-item .duration').evaluateAll(nodes => nodes.map(node => Number(node.value)));
  expect(savedAfterResume).toEqual(savedBefore);
  expect(errors).toEqual([]);
});
