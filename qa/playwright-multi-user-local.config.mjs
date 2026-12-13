import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'**/qa-multi-user-db-local.spec.mjs',workers:1,timeout:60000,use:{baseURL:'http://127.0.0.1:3102'}});
