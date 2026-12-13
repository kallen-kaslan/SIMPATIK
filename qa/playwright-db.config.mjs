import { defineConfig } from '@playwright/test';

const baseURL = process.env.QA_BASE_URL ?? 'http://127.0.0.1:3102';

export default defineConfig({
  testDir:'./tests',
  testMatch:'**/qa-*-db.spec.mjs',
  workers:1,
  timeout:60000,
  reporter:[['list'],['json',{outputFile:'../qa-artifacts/2026-12-07-gate-1a/qa-api-db-results.json'}]],
  webServer:{command:'node start-db-app.mjs',url:`${baseURL}/api/status`,reuseExistingServer:true,timeout:120000},
  use:{baseURL},
});
