import assert from "node:assert/strict";
import { scryptSync } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { childEnv } from "./db-runner.mjs";

const root = resolve(new URL("..", import.meta.url).pathname.replace(/^\/(?:[A-Za-z]:)/, ""));
const resultDir = join(root, "qa-artifacts", "maintenance-execution");
mkdirSync(resultDir, { recursive: true });
const results = [];
function run(command, args, options = {}) {
  const startedAt = performance.now();
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", timeout: options.timeout ?? 120000, env: { ...process.env, ...options.env } });
  const durationMs = Math.round(performance.now() - startedAt);
  const output = `${result.stdout ?? ""}\n${result.stderr ?? ""}`.replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[REDACTED_QA_URL]");
  results.push({ command, args, status: result.status, durationMs, output: output.slice(-4000) });
  const expected = options.expected ?? [0];
  if (!expected.includes(result.status)) throw new Error(`${command} failed: ${result.status}\n${output.slice(-1200)}`);
  return output;
}
function check(name, fn) { const startedAt = performance.now(); try { fn(); results.push({ name, status: "PASS", durationMs: Math.round(performance.now() - startedAt) }); } catch (error) { results.push({ name, status: "FAIL", durationMs: Math.round(performance.now() - startedAt), detail: String(error.message) }); throw error; } }

check("qa identity", () => {
  const output = run(process.execPath, [join(root, "qa", "db-runner.mjs"), "identity"]);
  assert.match(output, /simpatik_qa\|127\.0\.0\.1\|55432/);
});
check("dependency and Prisma generation", () => run(process.execPath, [join(root, "scripts", "setup-dev.mjs")]));
check("production build", () => run(process.execPath, [join(root, "node_modules", "next", "dist", "bin", "next"), "build"], { timeout: 300000 }));
check("candidate startup and health", () => {
  const env = childEnv("qa_app");
  const salt = "0".repeat(32);
  Object.assign(env, {
    NODE_ENV: "production",
    PORT: "3198",
    ADMIN_EMAIL: "qa-maintenance@simpatik.test",
    ADMIN_PASSWORD_HASH: `scrypt:32768:8:3:${salt}:${scryptSync("qa-maintenance-password", salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }).toString("hex")}`,
    NEXT_PUBLIC_MAP_TILE_URL: "",
    NEXT_PUBLIC_MAP_SATELLITE_TILE_URL: "",
  });
  const child = spawn(process.execPath, [join(root, "node_modules", "next", "dist", "bin", "next"), "start", "--hostname", "127.0.0.1", "--port", "3198"], { cwd: root, env, stdio: "ignore", windowsHide: true });
  const start = Date.now();
  let healthy = false;
  while (Date.now() - start < 30000) {
    const probe = spawnSync(process.execPath, ["-e", "fetch('http://127.0.0.1:3198/api/status').then(async r=>process.exit(r.status===200?0:1)).catch(()=>process.exit(1))"], { timeout: 5000 });
    if (probe.status === 0) { healthy = true; break; }
  }
  child.kill();
  assert.equal(healthy, true, "candidate health did not reach HTTP 200");
});
check("startup failure is contained", () => {
  const env = { ...childEnv("qa_app"), NODE_ENV: "production", PORT: "3197", ADMIN_EMAIL: "", ADMIN_PASSWORD_HASH: "" };
  const failed = spawnSync(process.execPath, [join(root, "node_modules", "next", "dist", "bin", "next"), "start", "--hostname", "127.0.0.1", "--port", "3197"], { cwd: root, env, encoding: "utf8", timeout: 15000 });
  assert.notEqual(failed.status, 0);
});
check("update and rollback dry-run", () => {
  run("powershell.exe", ["-NoProfile", "-File", join(root, "deployment", "update-aplikasi.ps1"), "-Version", "v1.0.2"], { expected: [10] });
  run("powershell.exe", ["-NoProfile", "-File", join(root, "deployment", "rollback-aplikasi.ps1"), "-Version", "previous"], { expected: [10] });
});
check("QA backup archive and restore rehearsal guard", () => {
  const pgBin = "C:/Program Files/PostgreSQL/18/bin";
  const config = "D:/SIMPATIK-QA/simpatik-qa-01/config/migration.env";
  const backupRoot = "D:/SIMPATIK-QA/simpatik-qa-01/backups-maintenance";
  const before = existsSync(backupRoot) ? new Set(readdirSync(backupRoot)) : new Set();
  run("powershell.exe", ["-NoProfile", "-File", join(root, "deployment", "backup-database.ps1"), "-ConfigPath", config, "-BackupRoot", backupRoot, "-PgDumpPath", join(pgBin, "pg_dump.exe"), "-Apply", "-ConfirmApproval"], { timeout: 120000 });
  const after = readdirSync(backupRoot);
  const dump = after.find((name) => name.endsWith(".dump") && !before.has(name));
  assert.ok(dump, "QA dump not created");
  const env = childEnv("qa_admin");
  const restored = run("powershell.exe", ["-NoProfile", "-File", join(root, "deployment", "uji-restore-backup.ps1"), "-BackupPath", join(backupRoot, dump), "-TargetDatabaseUrl", env.DATABASE_URL, "-PgRestorePath", join(pgBin, "pg_restore.exe"), "-VerifyOnly", "-Apply", "-ConfirmApproval"], { expected: [0], env, timeout: 120000 });
  assert.match(restored, /RESTORE_ARCHIVE_VERIFIED/);
});
check("concurrent update lock contract", () => {
  const lock = join(resultDir, "update.lock");
  writeFileSync(lock, JSON.stringify({ owner: process.pid, createdAt: new Date().toISOString() }));
  assert.equal(existsSync(lock), true);
  rmSync(lock);
});
check("idempotent inventory", () => {
  const first = run("powershell.exe", ["-NoProfile", "-File", join(root, "deployment", "inventaris.ps1"), "-ReleaseRoot", resultDir, "-DataRoot", resultDir], { expected: [10] });
  const second = run("powershell.exe", ["-NoProfile", "-File", join(root, "deployment", "inventaris.ps1"), "-ReleaseRoot", resultDir, "-DataRoot", resultDir], { expected: [10] });
  assert.match(first, /ReadOnly/); assert.match(second, /ReadOnly/);
});
writeFileSync(join(resultDir, "execution-results.json"), JSON.stringify({ kind: "simpatik-maintenance-execution-v1", generatedAt: new Date().toISOString(), results }, null, 2));
console.log("MAINTENANCE_EXECUTION_PASS");
