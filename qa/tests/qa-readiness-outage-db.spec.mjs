import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const dataDir = 'D:/SIMPATIK-QA/simpatik-qa-01/data';
const pgCtl = 'C:/Program Files/PostgreSQL/18/bin/pg_ctl.exe';
const logFile = 'D:/SIMPATIK-QA/simpatik-qa-01/logs/qa-gate-readiness.log';

function ctl(...args) {
  const result = spawnSync(pgCtl, ['-D', dataDir, ...args], { encoding: 'utf8', timeout: 30000 });
  expect(result.status, `${args.join(' ')} failed: ${result.stderr}`).toBe(0);
}

test('readiness changes to 503 during disposable DB outage and recovers', async ({ request }) => {
  expect(existsSync(`${dataDir}/ownership.json`)).toBeTruthy();
  const healthy = await request.get('/api/status');
  expect(healthy.status()).toBe(200);
  try {
    ctl('stop', '-m', 'fast');
    const unavailable = await request.get('/api/status', { timeout: 20000 });
    expect(unavailable.status()).toBe(503);
    expect(await unavailable.json()).toEqual({ aplikasi: 'SIMPATIK', status: 'belum_siap', versi: '1.0.1', penyimpanan: 'postgis' });
  } finally {
    ctl('-l', logFile, 'start');
  }
  const recovered = await request.get('/api/status', { timeout: 20000 });
  expect(recovered.status()).toBe(200);
  expect(await recovered.json()).toEqual({ aplikasi: 'SIMPATIK', status: 'siap', versi: '1.0.1', penyimpanan: 'postgis' });
});
