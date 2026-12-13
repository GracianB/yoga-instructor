const { test, expect } = require('@playwright/test');

test('Smart Class Builder creates an editable local proposal and applies it to Lotus', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const response = await page.goto('/studio/index.html#editor', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);
  await page.locator('#language-toggle').click();
  await expect(page.locator('#v5-style')).toBeVisible();
  await expect(page.locator('#class-picker')).toBeVisible();
  await page.locator('#v5-style').selectOption('mobility');
  await page.locator('#v4-duration').selectOption('30');
  await page.locator('#v4-goal').selectOption({ label: 'Mobility' });
  await page.locator('.v5-exclusions summary').click();
  await expect(page.locator('[name="v5-exclude-pose"][value="cat"]')).toBeVisible();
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
  for (const row of await page.locator('.v5-proposal-row').all()) {
    const duration = row.getByRole('spinbutton');
    if (await duration.inputValue() !== '300') { await duration.fill('600'); await duration.dispatchEvent('change'); }
  }
  await expect(page.locator('[data-v5-proposal-summary]')).toContainText('25 min');
  await page.locator('[data-v5-apply]').click();

  await expect(page.locator('.sequence-item')).toHaveCount(3);
  await expect(page.locator('.sequence-item[data-pose-id="cat"]')).toHaveCount(0);
  await expect(page.locator('.sequence-item').first()).toHaveAttribute('data-pose-id', 'arrive');
  const durationsAfterApply = await page.locator('.sequence-item .duration').evaluateAll(inputs => inputs.map(input => Number(input.value)));
  expect(durationsAfterApply).toHaveLength(3);
  expect(durationsAfterApply[0]).toBe(300);
  expect(durationsAfterApply.reduce((sum, seconds) => sum + seconds, 0)).toBe(1500);
  await expect(page.locator('.sequence-item').first().locator('.duration')).toHaveValue('300');
  await expect(page.locator('.sequence-item').first().locator('.sequence-notes')).toHaveValue('Instructor preference to review: Pause before standing.');
  await expect(page.locator('#v4-total')).toHaveText('25 min');
  await expect(page.locator('#total-duration')).toHaveText('25:00');
  await expect(page.locator('#class-picker')).toBeVisible();
  const activeClassId = await page.locator('#class-picker').inputValue();
  await page.locator('#save-sequence').click();
  await expect(page.locator('#save-state')).toContainText(/guardado localmente|saved locally/i);
  const readStoredDurations = () => page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('yoga-studio', 2);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return new Promise((resolve, reject) => {
      const request = db.transaction('sequences').objectStore('sequences').get('current');
      request.onsuccess = () => resolve(request.result?.items?.map(item => Number(item.duration)) || []);
      request.onerror = () => reject(request.error);
    });
  });
  await expect.poll(readStoredDurations).toEqual(durationsAfterApply);
  const readStoredClassDurations = () => page.evaluate(async id => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('yoga-studio-v3', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return new Promise((resolve, reject) => {
      const request = db.transaction('classes').objectStore('classes').get(id);
      request.onsuccess = () => resolve(request.result?.items?.map(item => Number(item.duration)) || []);
      request.onerror = () => reject(request.error);
    });
  }, activeClassId);
  await expect.poll(readStoredClassDurations).toEqual(durationsAfterApply);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.sequence-item')).toHaveCount(3);
  const durationsAfterReload = await page.locator('.sequence-item .duration').evaluateAll(inputs => inputs.map(input => Number(input.value)));
  expect(durationsAfterReload).toEqual(durationsAfterApply);
  expect(durationsAfterReload.reduce((sum, seconds) => sum + seconds, 0)).toBe(1500);
  await expect(page.locator('.sequence-item').first().locator('.duration')).toHaveValue('300');
  await expect(page.locator('.sequence-item').first().locator('.sequence-notes')).toHaveValue('Instructor preference to review: Pause before standing.');
  await expect(page.locator('.sequence-item').first().locator('.v4-phase')).toHaveValue('Calentamiento');
  await expect(page.locator('#v4-total')).toHaveText('25 min');
  await expect(page.locator('#total-duration')).toHaveText('25:00');
  await expect.poll(readStoredDurations).toEqual(durationsAfterApply);
  await expect.poll(readStoredClassDurations).toEqual(durationsAfterApply);
  await page.screenshot({ path: testInfo.outputPath('builder-persisted-25min.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('Asana Atlas supports search, favourites and saved local collections across reload and language switch', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto('/studio/index.html#atlas', { waitUntil: 'domcontentloaded' });
  expect(response?.status()).toBe(200);
  await expect(page.locator('.atlas-card')).toHaveCount(6);
  await page.locator('#v5-atlas-search').fill('guerrero');
  await expect(page.locator('.atlas-card')).toHaveCount(1);
  await expect(page.locator('.atlas-card').first()).toHaveAttribute('data-pose-id', 'warrior');
  await page.locator('.v5-favorite').click();
  await page.locator('#v5-atlas-search').clear();
  await page.locator('#v5-atlas-collection').selectOption('favorites');
  await expect(page.locator('.atlas-card')).toHaveCount(1);
  await page.locator('#v5-atlas-collection').selectOption('all');
  await page.locator('[name="v5-atlas-select"][value="cat"]').check();
  await page.locator('[name="v5-atlas-select"][value="rest"]').check();
  await page.locator('#v5-collection-name').fill('Evening reset');
  await page.locator('[data-v5-collection-save]').click();
  await expect(page.locator('.atlas-card')).toHaveCount(2);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#v5-atlas-collection').selectOption('collection:Evening reset');
  await expect(page.locator('.atlas-card')).toHaveCount(2);
  await page.locator('#language-toggle').click();
  await expect(page.locator('.atlas-card[data-pose-id="cat"]')).toContainText('Cat and cow');
  await expect(page.locator('.atlas-card')).toHaveCount(2);
  await page.locator('#language-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.locator('[data-v5-atlas-compare]')).toHaveText('Confronta due posizioni');
  expect(errors).toEqual([]);
});

test('Atlas compares verified catalog entries and adds selected poses to the existing builder', async ({ page }) => {
  await page.goto('/studio/index.html#atlas', { waitUntil: 'domcontentloaded' });
  await page.locator('[name="v5-atlas-select"][value="cat"]').check();
  await page.locator('[name="v5-atlas-select"][value="tree"]').check();
  await page.locator('[data-v5-atlas-compare]').click();
  await expect(page.locator('[data-v5-atlas-comparison]')).toBeVisible();
  await expect(page.locator('.v5-atlas-compare-grid article')).toHaveCount(2);
  await expect(page.locator('[data-v5-atlas-comparison]')).toContainText('Marjaryasana / Bitilasana');
  await page.locator('[data-v5-atlas-add]').click();
  await expect(page).toHaveURL(/#editor$/);
  await expect(page.locator('.sequence-item')).toHaveCount(2);
  await expect(page.locator('.sequence-item').nth(0)).toHaveAttribute('data-pose-id', 'cat');
  await expect(page.locator('.sequence-item').nth(1)).toHaveAttribute('data-pose-id', 'tree');
});

test('Sequence editor supports in-memory undo and redo for duration and order edits', async ({ page }) => {
  await page.goto('/studio/index.html#editor', { waitUntil: 'domcontentloaded' });
  await page.locator('.library-card[data-pose-id="arrive"]').click();
  await page.locator('.library-card[data-pose-id="cat"]').click();
  const firstDuration = page.locator('.sequence-item').first().locator('.duration');
  const originalDuration = await firstDuration.inputValue();
  await firstDuration.fill('90');
  await page.locator('#undo-sequence').click();
  await expect(page.locator('.sequence-item').first().locator('.duration')).toHaveValue(originalDuration);
  await page.locator('#redo-sequence').click();
  await expect(page.locator('.sequence-item').first().locator('.duration')).toHaveValue('90');
  await page.locator('.sequence-item').first().getByRole('button', { name: 'Bajar' }).click();
  await expect(page.locator('.sequence-item').first()).toHaveAttribute('data-pose-id', 'cat');
  await page.locator('#undo-sequence').click();
  await expect(page.locator('.sequence-item').first()).toHaveAttribute('data-pose-id', 'arrive');
  await page.locator('#redo-sequence').click();
  await expect(page.locator('.sequence-item').first()).toHaveAttribute('data-pose-id', 'cat');
});

test('Italian language switching preserves the active sequence and legacy V4 phases', async ({ page }) => {
  await page.goto('/studio/index.html#editor', { waitUntil: 'domcontentloaded' });
  await page.locator('.library-card[data-pose-id="arrive"]').click();
  const duration = await page.locator('.sequence-item .duration').inputValue();
  const phase = page.locator('.sequence-item .v4-phase').first();
  await phase.selectOption('Equilibrio');
  await phase.dispatchEvent('change');
  for (let index = 0; index < 2; index += 1) await page.locator('#language-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.locator('.sequence-item')).toHaveCount(1);
  await expect(page.locator('.sequence-item .duration').first()).toHaveValue(duration);
  await expect(page.locator('.sequence-item .v4-phase').first()).toHaveValue('Equilibrio');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'it');
  await expect(page.locator('.sequence-item .duration').first()).toHaveValue(duration);
  await expect(page.locator('.sequence-item .v4-phase').first()).toHaveValue('Equilibrio');
});
