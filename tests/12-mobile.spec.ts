import { test, expect } from '@playwright/test';
import { loginViaUI } from './helpers';

test.describe('12. Mobile Responsiveness (360x740 Viewport)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('map page has no horizontal overflow and cells remain tappable', async ({ page }) => {
    await loginViaUI(page, 'technician');

    // Verify no horizontal document overflow at 360px
    const hasNoHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= document.documentElement.clientWidth;
    });
    expect(hasNoHorizontalOverflow).toBe(true);

    // Verify map cells are rendered and tappable
    const cellA1 = page.locator('[data-testid="cell-A1"]');
    await expect(cellA1).toBeVisible();
    await cellA1.click();

    // Details panel opens
    await expect(page.locator('[data-testid="pallet-details"]')).toBeVisible();
  });

  test('auditor dashboard has no horizontal overflow at 360px', async ({ page }) => {
    await loginViaUI(page, 'auditor');

    await page.goto('/dashboard');
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('[data-testid="dashboard-chart"]')).toBeVisible({ timeout: 10000 });

    const hasNoHorizontalOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth <= document.documentElement.clientWidth;
    });
    expect(hasNoHorizontalOverflow).toBe(true);
  });
});
