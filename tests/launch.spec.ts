import { expect, test } from '@playwright/test';

test('first launch opens by itself, once', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.door')).toBeVisible();
  await expect(page.locator('.door')).toHaveCount(0, { timeout: 8000 });
  await page.reload();
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.locator('.door')).toHaveCount(0);
});
test('first launch can be skipped with a tap', async ({ page }) => {
  await page.goto('/');
  await page.locator('.door').click();
  await expect(page.locator('.door')).toHaveCount(0, { timeout: 500 });
});
