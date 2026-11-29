import { test, expect } from '@playwright/test';
import { loginViaUI, Role } from './helpers';

test.describe('9. Shuttle Telemetry Page', () => {
  const roles: Role[] = ['admin', 'auditor', 'technician'];

  for (const role of roles) {
    test(`${role} can view shuttle telemetry metrics`, async ({ page }) => {
      await loginViaUI(page, role);

      await page.locator('[data-testid="nav-shuttle"]').click();
      await page.waitForURL('**/shuttle', { timeout: 7000 });

      // Verify required shuttle data-testids
      const idEl = page.locator('[data-testid="shuttle-id"]');
      const statusEl = page.locator('[data-testid="shuttle-status"]');
      const batteryEl = page.locator('[data-testid="shuttle-battery"]');

      await expect(idEl).toBeVisible();
      await expect(statusEl).toBeVisible();
      await expect(batteryEl).toBeVisible();

      // Assert non-empty content
      expect((await idEl.innerText()).trim().length).toBeGreaterThan(0);
      expect((await statusEl.innerText()).trim().length).toBeGreaterThan(0);
      expect(await batteryEl.innerText()).toMatch(/\d+%/);
    });
  }
});
