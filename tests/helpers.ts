import { Page, APIRequestContext, expect } from '@playwright/test';

export type Role = 'admin' | 'auditor' | 'technician';

export const API_BASE = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export const UI_BASE = (
  process.env.UI_BASE_URL ||
  process.env.BASE_URL ||
  'http://127.0.0.1:5173'
).replace(/\/+$/, '');

/**
 * Reads credentials strictly from environment variables.
 * Fails fast naming the missing variable if password is not set.
 */
export function getCredentials(role: Role): { username: string; password: string } {
  if (role === 'admin') {
    const username = process.env.EVAL_ADMIN_USERNAME || 'demo_admin';
    const password = process.env.EVAL_ADMIN_PASSWORD;
    if (!password) {
      throw new Error('Missing required environment variable: EVAL_ADMIN_PASSWORD');
    }
    return { username, password };
  }

  if (role === 'auditor') {
    const username = process.env.EVAL_AUDITOR_USERNAME || 'demo_auditor';
    const password = process.env.EVAL_AUDITOR_PASSWORD;
    if (!password) {
      throw new Error('Missing required environment variable: EVAL_AUDITOR_PASSWORD');
    }
    return { username, password };
  }

  const username = process.env.EVAL_TECHNICIAN_USERNAME || 'demo_technician';
  const password = process.env.EVAL_TECHNICIAN_PASSWORD;
  if (!password) {
    throw new Error('Missing required environment variable: EVAL_TECHNICIAN_PASSWORD');
  }
  return { username, password };
}

/**
 * Logs in via the UI form and waits for redirection to /map.
 */
export async function loginViaUI(page: Page, role: Role): Promise<{ username: string }> {
  const { username, password } = getCredentials(role);

  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  const usernameInput = page.locator('[data-testid="login-username"]');
  const passwordInput = page.locator('[data-testid="login-password"]');
  const submitButton = page.locator('[data-testid="login-submit"]');

  await usernameInput.fill(username);
  await passwordInput.fill(password);
  await submitButton.click();

  // Wait for map page to load
  await page.waitForURL('**/map', { timeout: 10000 });
  await expect(page.locator('[data-testid="map-grid"]')).toBeVisible({ timeout: 10000 });

  return { username };
}

/**
 * Authenticates against the backend API and returns the auth token.
 */
export async function apiLogin(request: APIRequestContext, role: Role): Promise<string> {
  const { username, password } = getCredentials(role);

  const response = await request.post(`${API_BASE}/api/auth/login/`, {
    data: { username, password },
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok()) {
    const body = await response.text();
    throw new Error(`apiLogin failed for ${username} with status ${response.status()}: ${body}`);
  }

  const data = await response.json();
  return data.token;
}

/**
 * Queries the map and finds a currently free storage location (excluding A1).
 */
export async function getFreeCell(request: APIRequestContext, token: string): Promise<string> {
  const response = await request.get(`${API_BASE}/api/map/`, {
    headers: { Authorization: `Token ${token}` },
  });

  if (!response.ok()) {
    throw new Error(`getFreeCell failed with status ${response.status()}`);
  }

  const data = await response.json();
  const freeCell = data.locations.find(
    (loc: { is_transfer_point: boolean; occupied: boolean; code: string }) =>
      !loc.is_transfer_point && !loc.occupied
  );

  if (!freeCell) {
    throw new Error('No free storage locations available in the warehouse.');
  }

  return freeCell.code;
}

/**
 * Loads a pallet into a destination cell via API.
 */
export async function apiLoad(
  request: APIRequestContext,
  token: string,
  payload: {
    pallet_number: string;
    barcode: string;
    item_name: string;
    quantity: number;
    destination: string;
  }
) {
  const response = await request.post(`${API_BASE}/api/pallets/load/`, {
    data: payload,
    headers: {
      Authorization: `Token ${token}`,
      'Content-Type': 'application/json',
    },
  });

  return response;
}

/**
 * Unloads a location via API.
 */
export async function apiUnload(request: APIRequestContext, token: string, locationCode: string) {
  const response = await request.post(`${API_BASE}/api/locations/${locationCode}/unload/`, {
    headers: { Authorization: `Token ${token}` },
  });

  return response;
}

/**
 * Generates unique identifiers for pallets, barcodes, and usernames.
 */
export function generateId(prefix = 'PW'): string {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  return `${prefix}-${ts}-${rand}`;
}
