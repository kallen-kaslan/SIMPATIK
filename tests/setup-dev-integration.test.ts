import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("setup:dev integrates wizard profiles planner database validation and provider setup", () => {
  const source = readFileSync("scripts/setup-dev.mjs", "utf8");
  const wizard = readFileSync("scripts/setup-wizard.ts", "utf8");
  for (const token of [
    "buatRencanaSetup",
    "validateEnvironmentProfile",
    "amankanEnv",
    "db:check",
    "DATABASE_URL",
    "NEXT_PUBLIC_MAP_TILE_URL",
    "QA_DATABASE_PORT",
  ]) assert.match(`${source}\n${wizard}`, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(source, /db:check/);
  assert.match(source, /SETUP_ENV_NOT_CREATED/);
});

test("setup planner exposes demo mode and reuse QA does not mutate database", () => {
  const source = readFileSync("scripts/setup-plan.ts", "utf8");
  assert.match(source, /"demo"/);
  assert.match(source, /mutatesDatabase: false/);
});

test("database check verifies target identity PostGIS schema and migration ledger", () => {
  const source = readFileSync("scripts/periksa-db.ts", "utf8");
  for (const token of ["current_database()", "inet_server_port()", "postgis", "to_regclass", "_prisma_migrations", "gudangMaster.count", "hasilPencocokan.count"]) assert.match(source, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

test("restart uses guarded dev runtime", () => {
  const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(packageJson.scripts.restart, "node scripts/hentikan-dev.mjs && npm run dev");
});
