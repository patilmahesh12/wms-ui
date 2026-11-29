import { test, expect } from '@playwright/test';
import { apiLogin, API_BASE } from './helpers';

test.describe('3. Role Enforcement at the API Layer', () => {
  test('technician token is rejected with 403 on /api/dashboard/ and /api/users/', async ({
    request,
  }) => {
    const techToken = await apiLogin(request, 'technician');

    const dashResp = await request.get(`${API_BASE}/api/dashboard/`, {
      headers: { Authorization: `Token ${techToken}` },
    });
    expect(dashResp.status()).toBe(403);

    const usersResp = await request.get(`${API_BASE}/api/users/`, {
      headers: { Authorization: `Token ${techToken}` },
    });
    expect(usersResp.status()).toBe(403);
  });

  test('auditor token is rejected with 403 on /api/pallets/load/ and /api/locations/<code>/unload/', async ({
    request,
  }) => {
    const auditorToken = await apiLogin(request, 'auditor');

    const loadResp = await request.post(`${API_BASE}/api/pallets/load/`, {
      data: {
        pallet_number: 'AUD-FAIL-PLT',
        barcode: 'AUD-FAIL-BC',
        item_name: 'Forbidden Item',
        quantity: 10,
        destination: 'B1',
      },
      headers: { Authorization: `Token ${auditorToken}` },
    });
    expect(loadResp.status()).toBe(403);

    const unloadResp = await request.post(`${API_BASE}/api/locations/B2/unload/`, {
      headers: { Authorization: `Token ${auditorToken}` },
    });
    expect(unloadResp.status()).toBe(403);
  });

  test('unauthenticated requests without token return 401 Unauthorized', async ({ request }) => {
    const mapResp = await request.get(`${API_BASE}/api/map/`);
    expect(mapResp.status()).toBe(401);

    const shuttleResp = await request.get(`${API_BASE}/api/shuttle/`);
    expect(shuttleResp.status()).toBe(401);
  });
});
