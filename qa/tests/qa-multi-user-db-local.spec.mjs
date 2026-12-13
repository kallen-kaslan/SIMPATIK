import { test, expect, request } from '@playwright/test';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const base='http://127.0.0.1:3102';
const password='qa-synthetic-password';
async function login(client,email){const r=await client.post('/api/auth',{data:{email,password},headers:{Origin:base}});expect(r.ok()).toBeTruthy();}
test('ADMIN, USER A and USER C keep shared master and isolated workspaces',async({page,browser})=>{
 const admin=page.request; await login(admin,'qa-admin@simpatik.test');
 const aEmail=`qa-a-${crypto.randomUUID()}@simpatik.test`, cEmail=`qa-c-${crypto.randomUUID()}@simpatik.test`;
 let aId, cId, masterId, sessionId, contextC;
 const createdA=await admin.post('/api/akun',{headers:{Origin:base},data:{email:aEmail,nama:'QA A',sandi:password,role:'USER'}}); expect(createdA.ok()).toBeTruthy(); aId=(await createdA.json()).id;
 const createdC=await admin.post('/api/akun',{headers:{Origin:base},data:{email:cEmail,nama:'QA C',sandi:password,role:'USER'}}); expect(createdC.ok()).toBeTruthy(); cId=(await createdC.json()).id;
 const masterPayload={batchId:crypto.randomUUID(),nama:`QA Multi Master ${crypto.randomUUID()}`,kategori:'QA',file:'qa-multi.csv',titik:[{deskripsi:'QA-MULTI-1',x:107.6,y:-6.9}]};
 const master=await admin.post('/api/master',{headers:{Origin:base},data:masterPayload}); expect(master.ok()).toBeTruthy(); const masterBody=await master.json(); masterId=masterBody.id;
 const userA=await request.newContext({baseURL:base}); const userC=await request.newContext({baseURL:base});
 try {
  await login(userA,aEmail); await login(userC,cEmail);
  expect((await userA.get('/api/master')).ok()).toBeTruthy();
  expect((await userA.post('/api/master',{headers:{Origin:base},data:masterPayload})).status()).toBe(403);
  expect((await userC.post('/api/master',{headers:{Origin:base},data:masterPayload})).status()).toBe(403);
  const session=await userA.post('/api/cocokkan',{headers:{Origin:base},data:{batchId:crypto.randomUUID(),nama:'QA A Session',masterIds:[masterBody.id],toleransi:15,titik:[{deskripsi:'QA-MULTI-1',x:107.6,y:-6.9}],final:true}}); expect(session.ok()).toBeTruthy(); const sessionBody=await session.json(); sessionId=sessionBody.id;
  expect((await userC.get(`/api/sesi?id=${sessionBody.id}`)).status()).toBe(404);
  expect((await userC.get('/api/sesi')).ok()).toBeTruthy(); await expect((await userC.get('/api/sesi')).json()).resolves.toEqual({sesi:[]});
  expect((await admin.get(`/api/sesi?id=${sessionId}`)).status()).toBe(404);
  contextC = await browser.newContext({baseURL:base});
  const view=await contextC.newPage();
  await view.goto('/masuk');
  await view.getByLabel('Email').fill(cEmail);
  await view.getByLabel('Kata sandi').fill(password);
  await view.getByRole('button',{name:'Masuk ke SIMPATIK'}).click();
  await expect(view).toHaveURL(/\/ruang-kerja/);
  await view.goto('/gudang-master');
  await view.getByRole('button',{name:`Gunakan ${masterPayload.nama}`,exact:true}).click();
  await expect(view.getByRole('button',{name:'Hapus terpilih',exact:true})).toHaveCount(0);
  await view.getByRole('button',{name:'Cocokkan data',exact:true}).click();
  await expect(view.getByRole('dialog')).toBeVisible();
 } finally {
  try { await contextC?.close(); } catch {}
  await userA.dispose(); await userC.dispose();
  const cleanup = await import('node:child_process');
  const result = cleanup.spawnSync(process.execPath,['--import','tsx',fileURLToPath(new URL('../cleanup-multi-user.mjs',import.meta.url)),sessionId ?? '',masterId ?? '',aId ?? '',cId ?? ''],{encoding:'utf8',timeout:30000});
  expect(result.status).toBe(0);
 }
});
