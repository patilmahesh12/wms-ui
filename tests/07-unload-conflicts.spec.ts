import { test, expect } from '@playwright/test';
import {
  loginViaUI,
  apiLogin,
  apiLoad,
  apiUnload,
  getFreeCell,
  generateId,
} from './helpers';

test.describe('7. Unload Double-Unload & Remote Unload Conflicts', () => {
  test('second unload via API returns 409 Conflict', async ({ request }) => {
    const techToken = await apiLogin(request, 'technician');
    const targetCell = await getFreeCell(request, techToken);

    // Pre-load pallet
    await apiLoad(request, techToken, {
      pallet_number: generateId('PLT-TWICE'),
      barcode: generateId('BC-TWICE'),
      item_name: 'Twice Unload Item',
      quantity: 40,
      destination: targetCell,
    });

    // First unload: succeeds with 200
    const firstUnload = await apiUnload(request, techToken, targetCell);
    expect(firstUnload.status()).toBe(200);

    // Second unload on now-empty cell: fails with 409
    const secondUnload = await apiUnload(request, techToken, targetCell);
    expect(secondUnload.status()).toBe(409);
    const body = await secondUnload.json();
    expect(body.error.code).toBe('location_empty');
  });

  test('UI detects live unload from another session while details panel is open', async ({
    page,
    request,
  }) => {
    const techToken = await apiLogin(request, 'technician');
    const targetCell = await getFreeCell(request, techToken);

    await apiLoad(request, techToken, {
      pallet_number: generateId('PLT-REMOTE'),
      barcode: generateId('BC-REMOTE'),
      item_name: 'Remote Removed Item',
      quantity: 25,
      destination: targetCell,
    });

    try {
      await loginViaUI(page, 'technician');

      // Click cell to open details panel
      const cellLocator = page.locator(`[data-testid="cell-${targetCell}"]`);
      await expect(cellLocator).toHaveAttribute('data-state', 'occupied');
      await cellLocator.click();

      const details = page.locator('[data-testid="pallet-details"]');
      await expect(details).toBeVisible();

      // Now another user unloads this pallet via API
      await apiUnload(request, techToken, targetCell);

      // Within live polling interval (3-5s), UI notices location is now free and displays Pallet Removed alert
      await expect(page.locator('text=Pallet Removed')).toBeVisible({ timeout: 7000 });
      // Unload button is no longer visible
      await expect(details.locator('[data-testid="unload-button"]')).not.toBeVisible();
    } catch (err) {
      // Ensure cleanup in case of failure
      try {
        await apiUnload(request, techToken, targetCell);
      } catch {
        // already unloaded
      }
      throw err;
    }
  });
});
