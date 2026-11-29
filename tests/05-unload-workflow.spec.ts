import { test, expect } from '@playwright/test';
import {
  loginViaUI,
  apiLogin,
  apiLoad,
  apiUnload,
  getFreeCell,
  generateId,
} from './helpers';

test.describe('5. Unload Pallet Workflow (Technician UI)', () => {
  test('unloads an occupied cell with confirmation and frees the location', async ({
    page,
    request,
  }) => {
    const techToken = await apiLogin(request, 'technician');
    const targetCell = await getFreeCell(request, techToken);

    const palletNum = generateId('PLT-UNLOAD');
    const barcode = generateId('BC-UNLOAD');

    // Pre-load cell via API
    await apiLoad(request, techToken, {
      pallet_number: palletNum,
      barcode,
      item_name: 'Unload Test Bearings',
      quantity: 50,
      destination: targetCell,
    });

    try {
      await loginViaUI(page, 'technician');

      // Wait for map counts to load
      await expect(page.locator('[data-testid="map-count-occupied"]')).not.toHaveText('—');
      await expect(page.locator('[data-testid="map-count-free"]')).not.toHaveText('—');
      const initialOccupied = parseInt(
        await page.locator('[data-testid="map-count-occupied"]').innerText(),
        10
      );
      const initialFree = parseInt(
        await page.locator('[data-testid="map-count-free"]').innerText(),
        10
      );

      // Select target cell
      const cellLocator = page.locator(`[data-testid="cell-${targetCell}"]`);
      await expect(cellLocator).toHaveAttribute('data-state', 'occupied');
      await cellLocator.click();

      // Details panel opens
      const details = page.locator('[data-testid="pallet-details"]');
      await expect(details).toBeVisible();

      // Click unload button
      const unloadBtn = details.locator('[data-testid="unload-button"]');
      await expect(unloadBtn).toBeVisible();
      await unloadBtn.click();

      // Confirmation dialog appears
      const confirmBtn = page.locator('[data-testid="unload-confirm"]');
      await expect(confirmBtn).toBeVisible();
      await confirmBtn.click();

      // Success toast appears
      await expect(page.locator('[data-testid="toast-success"]')).toBeVisible({ timeout: 7000 });

      // Cell data-state becomes 'free'
      await expect(cellLocator).toHaveAttribute('data-state', 'free', { timeout: 7000 });

      // Counts delta: occupied - 1, free + 1
      await expect(page.locator('[data-testid="map-count-occupied"]')).toHaveText(
        String(initialOccupied - 1)
      );
      await expect(page.locator('[data-testid="map-count-free"]')).toHaveText(
        String(initialFree + 1)
      );
    } finally {
      // In case test failed before unload, ensure cell is cleared
      try {
        await apiUnload(request, techToken, targetCell);
      } catch {
        // already unloaded
      }
    }
  });
});
