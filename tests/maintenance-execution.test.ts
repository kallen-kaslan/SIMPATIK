import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(path, "utf8");

test("Maintenance Center launcher exposes every requested operator action", () => {
  const launcher = read("mulai-deploy.cmd");
  const center = read("deployment/maintenance-center.ps1");
  for (const label of [
    "Periksa kesehatan sistem",
    "Update aplikasi",
    "Rollback aplikasi",
    "Start, Stop, Restart",
    "Backup database",
    "Uji restore backup",
    "Log dan diagnosis",
    "Inventaris sistem",
    "Dokumentasi",
  ]) assert.match(center, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(launcher, /maintenance-center\.ps1/);
});

test("Maintenance Center distinguishes dry-run, prepare, and apply", () => {
  const center = read("deployment/maintenance-center.ps1");
  assert.match(center, /ValidateSet\('dry-run','prepare','apply'\)/);
  assert.match(center, /-Apply/);
  assert.match(center, /-ConfirmApproval/);
  assert.match(center, /Mutasi memerlukan konfirmasi/);
  assert.match(center, /\| Out-Host/);
});

test("menu rendering does not enter Action pipeline", () => {
  const center = read("deployment/maintenance-center.ps1");
  const menu = center.slice(center.indexOf("function Show-Menu"), center.indexOf("function Invoke-Health"));
  assert.doesNotMatch(menu, /Write-Output\s+'SIMPATIK Maintenance Center'\s*$/m);
  assert.match(menu, /Write-Output\s+'SIMPATIK Maintenance Center'\s*\|\s*Out-Host/);
});

test("restore dry-run can plan without archive or database target", () => {
  const center = read("deployment/maintenance-center.ps1");
  const restore = read("deployment/uji-restore-backup.ps1");
  assert.match(center, /Invoke-Restore/);
  assert.match(restore, /DRY_RUN: restore rehearsal/);
  assert.match(restore, /BackupPath = ''/);
  assert.match(restore, /TargetDatabaseUrl = ''/);
});

test("backup and restore scripts reject operational database targets", () => {
  const backup = read("deployment/backup-database.ps1");
  const restore = read("deployment/uji-restore-backup.ps1");
  for (const source of [backup, restore]) {
    assert.match(source, /55432/);
    assert.match(source, /5432/);
    assert.match(source, /127\.0\.0\.1/);
    assert.match(source, /ConfirmApproval/);
    assert.match(source, /Pg(Dump|Restore)Path/);
  }
  assert.match(restore, /GetLeftPart\(\[UriPartial\]::Path\)/);
});

test("inventory is read-only and reports configured deployment roots", () => {
  const inventory = read("deployment/inventaris.ps1");
  assert.match(inventory, /ReadOnly/);
  assert.match(inventory, /Get-DeploymentRoots/);
  assert.doesNotMatch(inventory, /Remove-Item|Drop-Database|pg_restore/);
});

test("local lifecycle controls verify ownership before stopping", () => {
  const lifecycle = read("scripts/maintenance-lifecycle.mjs");
  assert.match(lifecycle, /spawn\(/);
  assert.match(lifecycle, /marker/);
  assert.match(lifecycle, /commandLine/);
  assert.match(lifecycle, /process\.kill/);
  assert.doesNotMatch(lifecycle, /netstat|Get-NetTCPConnection/);
});
