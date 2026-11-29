import { test, expect } from '@playwright/test';
import {
  loginViaUI,
  apiLogin,
  apiLoad,
  apiUnload,
  getFreeCell,
  generateId,
} from './helpers';

test.describe('6. Load Pallet Validation & Failure Scenarios (UI)', () => {
  test('empty required fields are blocked client-side', async ({ page }) => {
    await loginViaUI(page, 'technician');

    await page.locator('[data-testid="load-button"]').click();
    await expect(page.locator('[data-testid="load-dialog"]')).toBeVisible();

    // Click submit with empty fields
    await page.locator('[data-testid="load-submit"]').click();

    // Expect field validation error messages
    await expect(page.locator('text=Pallet number is required.')).toBeVisible();
    await expect(page.locator('text=Barcode is required.')).toBeVisible();
    await expect(page.locator('text=Item name is required.')).toBeVisible();
    await expect(page.locator('text=Quantity is required.')).toBeVisible();

    // Dialog remains open
    await expect(page.locator('[data-testid="load-dialog"]')).toBeVisible();
  });

  test('invalid quantity (0, decimal) is rejected', async ({ page }) => {
    await loginViaUI(page, 'technician');

    await page.locator('[data-testid="load-button"]').click();
    await page.locator('[data-testid="load-pallet-number"]').fill('PLT-QTY-TEST');
    await page.locator('[data-testid="load-barcode"]').fill('BC-QTY-TEST');
    await page.locator('[data-testid="load-item"]').fill('Sample Item');

    // Test 0
    await page.locator('[data-testid="load-quantity"]').fill('0');
    await page.locator('[data-testid="load-submit"]').click();
    await expect(
      page.locator('text=Quantity must be a whole integer between 1 and 100,000.')
    ).toBeVisible();

    // Test decimal
    await page.locator('[data-testid="load-quantity"]').fill('12.5');
    await page.locator('[data-testid="load-submit"]').click();
    await expect(
      page.locator('text=Quantity must be a whole integer between 1 and 100,000.')
    ).toBeVisible();

    // Dialog remains open
    await expect(page.locator('[data-testid="load-dialog"]')).toBeVisible();
  });

  test('duplicate barcode returns 409 conflict and displays error banner while keeping entered values', async ({
    page,
    request,
  }) => {
    const techToken = await apiLogin(request, 'technician');
    const cellA = await getFreeCell(request, techToken);
    const existingBarcode = generateId('BC-DUP');

    // Pre-load pallet with this barcode into cellA
    await apiLoad(request, techToken, {
      pallet_number: generateId('PLT-EXIST'),
      barcode: existingBarcode,
      item_name: 'Existing Pallet',
      quantity: 10,
      destination: cellA,
    });

    try {
      await loginViaUI(page, 'technician');

      await page.locator('[data-testid="load-button"]').click();
      const newPalletNum = generateId('PLT-NEW');
      await page.locator('[data-testid="load-pallet-number"]').fill(newPalletNum);
      await page.locator('[data-testid="load-barcode"]').fill(existingBarcode); // duplicate
      await page.locator('[data-testid="load-item"]').fill('New Item');
      await page.locator('[data-testid="load-quantity"]').fill('20');

      await page.locator('[data-testid="load-submit"]').click();

      // Expect error banner
      const errorBanner = page.locator('[data-testid="load-error"]');
      await expect(errorBanner).toBeVisible({ timeout: 7000 });
      await expect(errorBanner).toContainText(`Barcode '${existingBarcode}' is already in stock.`);

      // Dialog stays open with entered values
      await expect(page.locator('[data-testid="load-dialog"]')).toBeVisible();
      await expect(page.locator('[data-testid="load-pallet-number"]')).toHaveValue(newPalletNum);
    } finally {
      await apiUnload(request, techToken, cellA);
    }
  });

  test('occupied destination conflict via race condition displays clear error', async ({
    page,
    request,
  }) => {
    const techToken = await apiLogin(request, 'technician');
    const targetCell = await getFreeCell(request, techToken);

    await loginViaUI(page, 'technician');

    await page.locator('[data-testid="load-button"]').click();
    await page.locator('[data-testid="load-destination"]').selectOption(targetCell);
    await page.locator('[data-testid="load-pallet-number"]').fill(generateId('PLT-RACE'));
    await page.locator('[data-testid="load-barcode"]').fill(generateId('BC-RACE'));
    await page.locator('[data-testid="load-item"]').fill('Race Test');
    await page.locator('[data-testid="load-quantity"]').fill('30');

    // While dialog is open, another session loads into targetCell
    const backgroundPallet = generateId('PLT-BG');
    await apiLoad(request, techToken, {
      pallet_number: backgroundPallet,
      barcode: generateId('BC-BG'),
      item_name: 'Background Item',
      quantity: 10,
      destination: targetCell,
    });

    try {
      // Now submit dialog with stale destination
      await page.locator('[data-testid="load-submit"]').click();

      // Expect error banner stating location is occupied
      const errorBanner = page.locator('[data-testid="load-error"]');
      await expect(errorBanner).toBeVisible({ timeout: 7000 });
      await expect(errorBanner).toContainText(targetCell);

      // Dialog stays open
      await expect(page.locator('[data-testid="load-dialog"]')).toBeVisible();
    } finally {
      await apiUnload(request, techToken, targetCell);
    }
  });
});
