import { test, expect } from '@playwright/test';
import { loginViaUI } from './helpers';

test.describe('13. Transfer Point A1 Characteristics', () => {
  test('A1 is marked as transfer point and cannot be unloaded or selected for storage', async ({
    page,
  }) => {
    await loginViaUI(page, 'technician');

    // 1. Assert A1 cell has data-state="transfer"
    const cellA1 = page.locator('[data-testid="cell-A1"]');
    await expect(cellA1).toBeVisible();
    await expect(cellA1).toHaveAttribute('data-state', 'transfer');

    // 2. Click A1 to inspect details panel
    await cellA1.click();
    const details = page.locator('[data-testid="pallet-details"]');
    await expect(details).toBeVisible();
    await expect(details.locator('text=Primary Transfer Point')).toBeVisible();

    // Verify unload button is NEVER offered for A1
    await expect(details.locator('[data-testid="unload-button"]')).not.toBeVisible();

    // Close panel
    await page.locator('button:has-text("Close Panel")').click();

    // 3. Open Load Pallet dialog
    await page.locator('[data-testid="load-button"]').click();
    await expect(page.locator('[data-testid="load-dialog"]')).toBeVisible();

    // Verify A1 is not listed as an option in the destination select
    const destinationSelect = page.locator('[data-testid="load-destination"]');
    const optionValues = await destinationSelect.locator('option').allInnerTexts();
    for (const opt of optionValues) {
      expect(opt).not.toContain('A1');
    }
  });
});
