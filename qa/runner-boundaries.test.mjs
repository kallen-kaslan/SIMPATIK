import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const qaDir = new URL("./", import.meta.url);
const browserConfig = fs.readFileSync(new URL("./playwright.config.mjs", qaDir), "utf8");
const dbConfig = fs.readFileSync(new URL("./playwright-db.config.mjs", qaDir), "utf8");

test("browser Playwright runner matches browser suites only", () => {
  assert.match(browserConfig, /testMatch\s*:\s*["']\*\*\/qa-\{browser,basemap,webgl,webgl-disabled\}\.spec\.mjs["']/);
  assert.doesNotMatch(browserConfig, /testMatch\s*:\s*["']qa-\*-db\.spec\.mjs["']/);
});

test("database Playwright runner matches browser DB suites only", () => {
  assert.match(dbConfig, /testMatch\s*:\s*["']\*\*\/qa-\*-db\.spec\.mjs["']/);
  assert.doesNotMatch(dbConfig, /testMatch\s*:\s*["']\*\*\/\*\.test\.mjs["']/);
});

test("final product E2E runner uses isolated production app rather than dev server", () => {
  const runner = fs.readFileSync(new URL("./start-final-e2e-app.mjs", qaDir), "utf8");
  assert.match(runner, /'production'/);
  assert.match(runner, /'start'/);
  assert.doesNotMatch(runner, /'dev'/);
  assert.match(runner, /3003/);
});

test("database Playwright runner pins one configurable local base URL", () => {
  assert.match(dbConfig, /QA_BASE_URL/);
  assert.match(dbConfig, /127\.0\.0\.1:3102/);
  assert.match(dbConfig, /reuseExistingServer:\s*true/);
});
