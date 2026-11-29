import { test, expect } from '@playwright/test';
import { loginViaUI, apiLogin, apiLoad, apiUnload, getFreeCell, generateId } from './helpers';

test.describe('2. Role Enforcement in UI', () => {
  test('technician visiting /dashboard and /users sees forbidden page', async ({ page }) => {
    await loginViaUI(page, 'technician');

    await page.goto('/dashboard');
    await expect(page.locator('text=Access Restricted')).toBeVisible();

    await page.goto('/users');
    await expect(page.locator('text=Access Restricted')).toBeVisible();
  });

  test('auditor visiting /users sees forbidden page', async ({ page }) => {
    await loginViaUI(page, 'auditor');

    await page.goto('/users');
    await expect(page.locator('text=Access Restricted')).toBeVisible();
  });

  test('auditor sees no load-button on map and no unload-button on occupied cell', async ({
    page,
    request,
  }) => {
    // Seed an occupied cell via technician API to ensure an occupied cell exists
    const techToken = await apiLogin(request, 'technician');
    const freeCell = await getFreeCell(request, techToken);
    const palletNum = generateId('PLT-AUD');
    const barcode = generateId('BC-AUD');

    await apiLoad(request, techToken, {
      pallet_number: palletNum,
      barcode,
      item_name: 'Auditor View Item',
      quantity: 15,
      destination: freeCell,
    });

    try {
      await loginViaUI(page, 'auditor');

      // Auditor should NOT see the load pallet button
      await expect(page.locator('[data-testid="load-button"]')).not.toBeVisible();

      // Click the occupied cell
      const cellLocator = page.locator(`[data-testid="cell-${freeCell}"]`);
      await expect(cellLocator).toBeVisible();
      await cellLocator.click();

      // Pallet details drawer opens, but unload-button is ABSENT
      const details = page.locator('[data-testid="pallet-details"]');
      await expect(details).toBeVisible();
      await expect(details.getByText(palletNum)).toBeVisible();
      await expect(details.locator('[data-testid="unload-button"]')).not.toBeVisible();
    } finally {
      // Clean up loaded cell
      await apiUnload(request, techToken, freeCell);
    }
  });
});
