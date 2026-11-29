import { test, expect } from '@playwright/test';
import { loginViaUI, getCredentials, generateId } from './helpers';

test.describe('11. User Administration & Lifecycle (Admin UI)', () => {
  test('creates a staff user, changes role, resets password, and deactivates', async ({
    page,
    browser,
  }) => {
    const { username: adminUsername } = getCredentials('admin');
    await loginViaUI(page, 'admin');

    await page.locator('[data-testid="nav-users"]').click();
    await page.waitForURL('**/users', { timeout: 7000 });
    await expect(page.locator('[data-testid="users-table"]')).toBeVisible();

    // 1. Verify admin cannot change own role or deactivate own account
    const selfRow = page.locator(`[data-testid="user-row-${adminUsername}"]`);
    await expect(selfRow).toBeVisible();
    const selfDeactivateBtn = selfRow.locator(`[data-testid="user-deactivate-${adminUsername}"]`);
    await expect(selfDeactivateBtn).toBeDisabled();

    // 2. Create a unique technician user
    const newUsername = generateId('pw_tech');
    const initialPassword = 'InitialStaffPassword123!';

    await page.locator('[data-testid="user-create-button"]').click();
    await expect(page.locator('[data-testid="user-create-username"]')).toBeVisible();

    await page.locator('[data-testid="user-create-username"]').fill(newUsername);
    await page.locator('[data-testid="user-create-password"]').fill(initialPassword);
    await page.locator('[data-testid="user-create-role"]').selectOption('technician');
    await page.locator('[data-testid="user-create-submit"]').click();

    // Verify user row appears in table
    const userRow = page.locator(`[data-testid="user-row-${newUsername}"]`);
    await expect(userRow).toBeVisible({ timeout: 7000 });

    // 3. Verify newly created user can log in via another context
    const userContext = await browser.newContext();
    const userPage = await userContext.newPage();

    await userPage.goto('/login');
    await userPage.locator('[data-testid="login-username"]').fill(newUsername);
    await userPage.locator('[data-testid="login-password"]').fill(initialPassword);
    await userPage.locator('[data-testid="login-submit"]').click();
    await userPage.waitForURL('**/map', { timeout: 7000 });
    // Technician should not see Dashboard or Users
    await expect(userPage.locator('[data-testid="nav-dashboard"]')).not.toBeVisible();
    await userContext.close();

    // 4. Admin changes role to auditor
    const roleSelect = page.locator(`[data-testid="user-role-select-${newUsername}"]`);
    await roleSelect.selectOption('auditor');
    await expect(page.locator('[data-testid="toast-success"]').filter({ hasText: 'updated to' })).toBeVisible({ timeout: 7000 });
    await expect(roleSelect).toHaveValue('auditor');

    // 5. Admin resets password
    const newPassword = 'UpdatedStaffPassword456!';
    const setPasswordBtn = page.locator(`[data-testid="user-setpassword-${newUsername}"]`);
    await setPasswordBtn.click();

    const newPwInput = page.locator('#set-new-password');
    await expect(newPwInput).toBeVisible();
    await newPwInput.fill(newPassword);
    await page.locator('button:has-text("Update Password")').click();
    await expect(page.locator('[data-testid="toast-success"]').filter({ hasText: 'Password updated' })).toBeVisible({ timeout: 7000 });

    // 6. Verify old password is rejected and new password succeeds
    const checkContext = await browser.newContext();
    const checkPage = await checkContext.newPage();

    await checkPage.goto('/login');
    await checkPage.locator('[data-testid="login-username"]').fill(newUsername);
    await checkPage.locator('[data-testid="login-password"]').fill(initialPassword);
    await checkPage.locator('[data-testid="login-submit"]').click();
    await expect(checkPage.locator('[data-testid="login-error"]')).toBeVisible();

    // Now log in with new password
    await checkPage.locator('[data-testid="login-password"]').fill(newPassword);
    await checkPage.locator('[data-testid="login-submit"]').click();
    await checkPage.waitForURL('**/map', { timeout: 7000 });
    // Role was updated to auditor, so Dashboard should be visible
    await expect(checkPage.locator('[data-testid="nav-dashboard"]')).toBeVisible();
    await checkContext.close();

    // 7. Admin deactivates the user
    const deactivateBtn = page.locator(`[data-testid="user-deactivate-${newUsername}"]`);
    await deactivateBtn.click();
    // Confirmation modal opens
    const confirmDeactBtn = page.locator('button:has-text("Deactivate Account")');
    await expect(confirmDeactBtn).toBeVisible();
    await confirmDeactBtn.click();

    await expect(page.locator('[data-testid="toast-success"]').filter({ hasText: 'deactivated' })).toBeVisible({ timeout: 7000 });
    await expect(userRow.locator('text=Inactive')).toBeVisible();

    // 8. Verify deactivated user can no longer log in
    const deactContext = await browser.newContext();
    const deactPage = await deactContext.newPage();

    await deactPage.goto('/login');
    await deactPage.locator('[data-testid="login-username"]').fill(newUsername);
    await deactPage.locator('[data-testid="login-password"]').fill(newPassword);
    await deactPage.locator('[data-testid="login-submit"]').click();

    await expect(deactPage.locator('[data-testid="login-error"]')).toBeVisible();
    await expect(deactPage).toHaveURL(/.*\/login/);
    await deactContext.close();
  });
});
