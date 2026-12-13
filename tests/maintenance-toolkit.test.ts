import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("maintenance toolkit exposes dry-run diagnose and repair modes", () => {
  const diagnose = readFileSync("deployment/diagnose.ps1", "utf8");
  const repair = readFileSync("deployment/repair-config.ps1", "utf8");
  assert.match(diagnose, /DRY_RUN/);
  assert.match(diagnose, /QaOnly/);
  assert.match(repair, /Require-ApplyApproval/);
  assert.match(repair, /existing secrets/);
});

test("update and rollback do not access database rollback or office paths", () => {
  const update = readFileSync("deployment/update-aplikasi.ps1", "utf8");
  const rollback = readFileSync("deployment/rollback-aplikasi.ps1", "utf8");
  assert.match(update, /DRY_RUN/);
  assert.match(rollback, /Database rollback ditolak/);
  assert.doesNotMatch(update + rollback, /E:\\website\\SIMPATIK|5432/);
});
