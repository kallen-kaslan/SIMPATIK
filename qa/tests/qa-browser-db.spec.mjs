import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
const base=process.env.QA_BASE_URL ?? 'http://127.0.0.1:3102';

test('atomic real login to PostGIS, browser read/refresh/export and cleanup',async({page})=>{
 const errors=[]; const external=[];
 // Tutorial normal untuk akun baru mengganti tabel dengan simulasi kosong; tandai selesai agar data nyata diuji.
 await page.addInitScript(()=>localStorage.setItem('simpatik:tutorial:v2:qa-admin%40simpatik.test','selesai'));
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{const u=new URL(route.request().url());if(!['127.0.0.1','localhost'].includes(u.hostname)){external.push(u.origin);return route.abort()}return route.continue()});
 let masterId; let sessionId;
 try {
  await page.goto('/masuk');
  await page.getByLabel('Email').fill('qa-admin@simpatik.test');
  await page.getByLabel('Kata sandi').fill('qa-synthetic-password');
  await page.getByRole('button',{name:'Masuk ke SIMPATIK'}).click();
  await expect(page).toHaveURL(/\/ruang-kerja/, {timeout:15000});

  const masterRes=await page.request.post('/api/master',{headers:{Origin:base},data:{batchId:crypto.randomUUID(),nama:'QA Atomic Browser Master',kategori:'TRAFO',file:'qa-atomic.csv',titik:[{deskripsi:'QA-ATOMIC-001',x:107.6,y:-6.9}]}});
  expect(masterRes.ok()).toBeTruthy(); masterId=(await masterRes.json()).id;
  const sessionRes=await page.request.post('/api/cocokkan',{headers:{Origin:base},data:{batchId:crypto.randomUUID(),nama:'QA Atomic Browser Session',masterIds:[masterId],toleransi:15,titik:[{deskripsi:'QA-ATOMIC-001',x:107.6,y:-6.9}],final:true}});
  expect(sessionRes.ok()).toBeTruthy(); sessionId=(await sessionRes.json()).id;
  const apiCheck=await page.request.get(`/api/sesi?id=${sessionId}&offset=0&limit=2500`);
  expect(apiCheck.ok()).toBeTruthy();
  const apiBody=await apiCheck.json();
  expect(apiBody.hasil.some(row=>row.deskripsiB==='QA-ATOMIC-001')).toBeTruthy();
  const sessionGets=[];
  page.on('response', response=>{if(new URL(response.url()).pathname==='/api/sesi')sessionGets.push({status:response.status(),url:response.url()})});

  await page.goto(`/ruang-kerja?sesi=${sessionId}`);
  const grid=page.getByRole('grid',{name:'Tabel hasil pencocokan'});
  await expect(grid).toContainText('QA-ATOMIC-001',{timeout:15000});
  await page.reload();
  await expect(grid).toContainText('QA-ATOMIC-001',{timeout:15000});
  const csv=await page.request.get(`/api/konfirmasi?sesiId=${sessionId}&format=csv`);
  expect(csv.ok()).toBeTruthy(); expect(await csv.text()).toContain('QA-ATOMIC-001');
  const persisted=await page.request.get(`/api/sesi?id=${sessionId}`);
  expect(persisted.ok()).toBeTruthy(); expect((await persisted.json()).hasil).toHaveLength(1);
 } finally {
  if(sessionId) await page.request.delete(`/api/sesi?id=${sessionId}`,{headers:{Origin:base}});
  if(masterId) await page.request.delete(`/api/master?id=${masterId}`,{headers:{Origin:base}});
 }
 if(errors.length) test.info().annotations.push({type:'browser-error',description:[...new Set(errors)].join(' | ')});
 if(external.length) test.info().annotations.push({type:'external-request',description:[...new Set(external)].join(' | ')});
});
