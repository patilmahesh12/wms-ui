import { test, expect } from '@playwright/test';
import { loginViaUI, getCredentials } from './helpers';

test.describe('1. Authentication & Navigation Visibility', () => {
  test('wrong password shows error and remains on login page', async ({ page }) => {
    const { username } = getCredentials('technician');

    await page.goto('/login');
    await page.locator('[data-testid="login-username"]').fill(username);
    await page.locator('[data-testid="login-password"]').fill('WrongPassword999!');
    await page.locator('[data-testid="login-submit"]').click();

    const errorEl = page.locator('[data-testid="login-error"]');
    await expect(errorEl).toBeVisible({ timeout: 5000 });
    await expect(page).toHaveURL(/.*\/login/);
  });

  test('technician logs in and sees Map and Shuttle navigation only', async ({ page }) => {
    await loginViaUI(page, 'technician');

    await expect(page.locator('[data-testid="nav-map"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-shuttle"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-dashboard"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="nav-users"]')).not.toBeVisible();
  });

  test('auditor logs in and sees Map, Shuttle, and Dashboard navigation', async ({ page }) => {
    await loginViaUI(page, 'auditor');

    await expect(page.locator('[data-testid="nav-map"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-shuttle"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-dashboard"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-users"]')).not.toBeVisible();
  });

  test('admin logs in and sees all navigation items including Users', async ({ page }) => {
    await loginViaUI(page, 'admin');

    await expect(page.locator('[data-testid="nav-map"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-shuttle"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-dashboard"]')).toBeVisible();
    await expect(page.locator('[data-testid="nav-users"]')).toBeVisible();
  });

  test('logout revokes session and redirects to login', async ({ page }) => {
    await loginViaUI(page, 'technician');

    const logoutBtn = page.locator('[data-testid="logout-button"]');
    await expect(logoutBtn).toBeVisible();
    await logoutBtn.click();

    await page.waitForURL('**/login', { timeout: 7000 });
    await expect(page.locator('[data-testid="login-username"]')).toBeVisible();

    // Verifying protected route access now redirects to login
    await page.goto('/map');
    await page.waitForURL('**/login', { timeout: 7000 });
  });

  test('unauthenticated access to protected route redirects to login', async ({ page }) => {
    await page.goto('/map');
    await page.waitForURL('**/login', { timeout: 7000 });
    await expect(page.locator('[data-testid="login-username"]')).toBeVisible();
  });
});
