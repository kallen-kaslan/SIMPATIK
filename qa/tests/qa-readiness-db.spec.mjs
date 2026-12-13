import { test, expect } from '@playwright/test';

test('disposable PostGIS reports healthy readiness without exposing connection details', async ({ request }) => {
  const response = await request.get('/api/status');
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ aplikasi: 'SIMPATIK', status: 'siap', versi: '1.0.1', penyimpanan: 'postgis' });
  expect(await response.text()).not.toMatch(/postgres|password|127\.0\.0\.1|55432/i);
});
