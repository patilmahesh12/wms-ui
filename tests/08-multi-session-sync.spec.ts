import { test, expect } from '@playwright/test';
import {
  loginViaUI,
  apiLogin,
  apiLoad,
  apiUnload,
  getFreeCell,
  generateId,
} from './helpers';

test.describe('8. Multi-Session Real-Time Synchronization', () => {
  test('auditor map view reflects technician load and unload operations within 5 seconds', async ({
    browser,
    request,
  }) => {
    const techToken = await apiLogin(request, 'technician');
    const targetCell = await getFreeCell(request, techToken);

    // Create two separate browser contexts
    const technicianContext = await browser.newContext();
    const auditorContext = await browser.newContext();

    const techPage = await technicianContext.newPage();
    const auditorPage = await auditorContext.newPage();

    try {
      // Log in both users
      await loginViaUI(techPage, 'technician');
      await loginViaUI(auditorPage, 'auditor');

      const auditorCellLocator = auditorPage.locator(`[data-testid="cell-${targetCell}"]`);
      await expect(auditorCellLocator).toHaveAttribute('data-state', 'free');

      // 1. Technician loads a pallet
      const palletNum = generateId('PLT-SYNC');
      await apiLoad(request, techToken, {
        pallet_number: palletNum,
        barcode: generateId('BC-SYNC'),
        item_name: 'Sync Verification Gears',
        quantity: 60,
        destination: targetCell,
      });

      // 2. Auditor's map polls every 3s: assert cell transitions to occupied within 5-7s
      await expect(auditorCellLocator).toHaveAttribute('data-state', 'occupied', {
        timeout: 7000,
      });

      // 3. Technician unloads the pallet
      await apiUnload(request, techToken, targetCell);

      // 4. Auditor's map transitions back to free within 5-7s
      await expect(auditorCellLocator).toHaveAttribute('data-state', 'free', {
        timeout: 7000,
      });
    } finally {
      // Ensure cell is unloaded
      try {
        await apiUnload(request, techToken, targetCell);
      } catch {
        // already clean
      }
      await technicianContext.close();
      await auditorContext.close();
    }
  });
});
