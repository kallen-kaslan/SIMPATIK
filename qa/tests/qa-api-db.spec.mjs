import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:3102';
const master = { batchId: crypto.randomUUID(), nama:'QA API Master', kategori:'TRAFO', file:'qa-api.csv', titik:[{deskripsi:'QA-API-1',x:107.6,y:-6.9}] };
let masterId;
let sessionId;

test('QA app points at disposable DB and preserves API idempotency/integrity', async ({ page }) => {
  const ctx=page.request;
  await page.setExtraHTTPHeaders({Origin:base});
  const login = await ctx.post('/api/auth', { data: { email: 'qa-admin@simpatik.test', password: 'qa-synthetic-password' } });
  expect(login.ok()).toBeTruthy();
  const first=await ctx.post('/api/master',{data:master}); expect(first.ok()).toBeTruthy(); const m=await first.json(); masterId=m.id;
  const retry=await ctx.post('/api/master',{data:master}); expect(retry.ok()).toBeTruthy(); expect((await retry.json()).id).toBe(masterId);
  const session=await ctx.post('/api/cocokkan',{data:{batchId:crypto.randomUUID(),nama:'QA API Session',masterIds:[masterId],toleransi:15,titik:[{deskripsi:'QA-API-1',x:107.6,y:-6.9}],final:true}});
  expect(session.ok()).toBeTruthy(); sessionId=(await session.json()).id;
  const read=await ctx.get(`/api/sesi?id=${sessionId}`); expect(read.ok()).toBeTruthy(); const body=await read.json(); expect(body.hasil).toHaveLength(1); expect(body.hasil[0].status).toBe('AKURAT');
  const map=await ctx.get(`/api/titik-peta?minX=107.5&maxX=107.7&minY=-7&maxY=-6&sesiId=${sessionId}`); expect(map.ok()).toBeTruthy(); expect((await map.json()).points.length).toBeGreaterThan(0);
  await ctx.dispose();
});
