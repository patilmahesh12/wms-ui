import { test, expect } from '@playwright/test';
import {
  loginViaUI,
  apiLogin,
  apiUnload,
  getFreeCell,
  generateId,
} from './helpers';

test.describe('4. Load Pallet Workflow (Technician UI)', () => {
  test('loads a pallet into a free storage location and reflects updated state', async ({
    page,
    request,
  }) => {
    const techToken = await apiLogin(request, 'technician');
    const targetCell = await getFreeCell(request, techToken);

    const palletNum = generateId('PLT-LOAD');
    const barcode = generateId('BC-LOAD');
    const itemName = 'Precision Pneumatic Valves';
    const quantity = '85';

    await loginViaUI(page, 'technician');

    // Wait for map counts to load
    await expect(page.locator('[data-testid="map-count-occupied"]')).not.toHaveText('—');
    await expect(page.locator('[data-testid="map-count-free"]')).not.toHaveText('—');
    const initialOccupied = parseInt(await page.locator('[data-testid="map-count-occupied"]').innerText(), 10);
    const initialFree = parseInt(await page.locator('[data-testid="map-count-free"]').innerText(), 10);

    try {
      // Click load pallet button
      await page.locator('[data-testid="load-button"]').click();
      await expect(page.locator('[data-testid="load-dialog"]')).toBeVisible();

      // Fill in pallet load form
      await page.locator('[data-testid="load-destination"]').selectOption(targetCell);
      await page.locator('[data-testid="load-pallet-number"]').fill(palletNum);
      await page.locator('[data-testid="load-barcode"]').fill(barcode);
      await page.locator('[data-testid="load-item"]').fill(itemName);
      await page.locator('[data-testid="load-quantity"]').fill(quantity);

      // Submit
      await page.locator('[data-testid="load-submit"]').click();

      // Expect success toast
      await expect(page.locator('[data-testid="toast-success"]')).toBeVisible({ timeout: 7000 });
      await expect(page.locator('[data-testid="load-dialog"]')).not.toBeVisible();

      // Assert cell data-state is now 'occupied'
      const cellLocator = page.locator(`[data-testid="cell-${targetCell}"]`);
      await expect(cellLocator).toHaveAttribute('data-state', 'occupied', { timeout: 7000 });

      // Assert count deltas: occupied + 1, free - 1
      await expect(page.locator('[data-testid="map-count-occupied"]')).toHaveText(
        String(initialOccupied + 1)
      );
      await expect(page.locator('[data-testid="map-count-free"]')).toHaveText(
        String(initialFree - 1)
      );

      // Click the cell and verify details in pallet-details drawer
      await cellLocator.click();
      const details = page.locator('[data-testid="pallet-details"]');
      await expect(details).toBeVisible();
      await expect(details.locator(`text=${palletNum}`)).toBeVisible();
      await expect(details.locator(`text=${barcode}`)).toBeVisible();
      await expect(details.locator(`text=${itemName}`)).toBeVisible();
    } finally {
      // Clean up by unloading the target cell
      await apiUnload(request, techToken, targetCell);
    }
  });
});
