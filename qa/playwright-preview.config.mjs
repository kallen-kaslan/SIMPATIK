import { defineConfig } from '@playwright/test';

const baseURL = process.env.QA_BASE_URL ?? 'http://127.0.0.1:3102';

export default defineConfig({
  testDir: '../tests/e2e',
  timeout: 60000,
  expect: { timeout: 15000 },
  workers: 1,
  testMatch: '**/*.spec.ts',
  webServer: undefined,
  use: {
    baseURL,
    channel: 'chrome',
    headless: true,
    viewport: { width: 1440, height: 1000 },
    launchOptions: { args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  reporter: [['list'], ['json', { outputFile: '../qa-artifacts/2026-12-12-local-recovery-freeze/product-e2e-results.json' }]],
});
