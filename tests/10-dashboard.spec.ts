import { test, expect } from '@playwright/test';
import { loginViaUI, Role } from './helpers';

test.describe('10. Auditor Dashboard & Historical Analytics', () => {
  const allowedRoles: Role[] = ['auditor', 'admin'];

  for (const role of allowedRoles) {
    test(`${role} views capacity stats, 7-day chart, and active pallet table`, async ({
      page,
    }) => {
      await loginViaUI(page, role);

      await page.locator('[data-testid="nav-dashboard"]').click();
      await page.waitForURL('**/dashboard', { timeout: 7000 });

      // Current stats cards
      const occupiedEl = page.locator('[data-testid="dashboard-occupied"]');
      const freeEl = page.locator('[data-testid="dashboard-free"]');
      const totalEl = page.locator('[data-testid="dashboard-total"]');
      const percentEl = page.locator('[data-testid="dashboard-percent"]');

      await expect(occupiedEl).toBeVisible();
      await expect(freeEl).toBeVisible();
      await expect(totalEl).toBeVisible();
      await expect(percentEl).toBeVisible();

      const occupied = parseInt(await occupiedEl.innerText(), 10);
      const free = parseInt(await freeEl.innerText(), 10);
      const total = parseInt(await totalEl.innerText(), 10);

      // Verify invariant: occupied + free == 24
      expect(total).toBe(24);
      expect(occupied + free).toBe(24);

      // Verify Recharts chart container
      const chartEl = page.locator('[data-testid="dashboard-chart"]');
      await expect(chartEl).toBeVisible();

      // Verify accessible data table has 7 days of records
      const tableRows = chartEl.locator('table tbody tr');
      await expect(tableRows).toHaveCount(7);

      // Verify active pallet table
      const palletTable = page.locator('[data-testid="dashboard-pallet-table"]');
      await expect(palletTable).toBeVisible();
    });
  }
});
