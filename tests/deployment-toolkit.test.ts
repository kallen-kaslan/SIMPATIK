import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseEnv } from "node:util";
import { spawnSync } from "node:child_process";
import test from "node:test";
import {
  buatDatabaseUrl,
  gabungEnv,
  klasifikasiDatabaseError,
  redaksiRahasia,
  validasiDeploymentEnv,
  akarDeployment,
  envUntukChildDeployment,
} from "../scripts/lib/deployment-config";

test("child deployment environment ignores inherited datasource and keeps validated target", () => {
  const env = envUntukChildDeployment(
    { DATABASE_URL: "postgresql://validated:secret@127.0.0.1:55432/simpatik_qa?schema=public", NODE_ENV: "production", SESSION_SECRET: "x".repeat(32) },
    { DATABASE_URL: "postgresql://repository:secret@127.0.0.1:5432/simpatik", PGHOST: "127.0.0.1", PGPORT: "5432", PRISMA_DATABASE_URL: "postgresql://wrong" },
  );
  assert.equal(env.DATABASE_URL, "postgresql://validated:secret@127.0.0.1:55432/simpatik_qa?schema=public");
  assert.equal(env.PGHOST, undefined);
  assert.equal(env.PGPORT, undefined);
  assert.equal(env.PRISMA_DATABASE_URL, undefined);
  assert.equal(env.SESSION_SECRET, "x".repeat(32));
});

test("QA migration runner uses guarded wrapper from runtime mirror", () => {
  const source = readFileSync("qa/db-runner.mjs", "utf8");
  assert.doesNotMatch(source, /node_modules\/prisma\/build\/index\.js.*migrate/);
  assert.match(source, /qaExecution/);
  const isolation = readFileSync("qa/isolation.mjs", "utf8");
  assert.match(isolation, /--confirm-approval/);
  assert.match(source, /qaConfig/);
  assert.match(source, /qaTarget/);
});

test("runtime deployment rejects an unconfirmed database identity and implicit port before connecting", () => {
  const dir = mkdtempSync(join(tmpdir(), "simpatik runtime "));
  const config = join(dir, "config.env");
  try {
    for (const target of ["127.0.0.1:55432/other", "127.0.0.1/simpatik_qa"]) {
      writeFileSync(config, `DATABASE_URL=postgresql://fixture:fixture-password@${target}?schema=public\n`);
      const result = spawnSync(process.execPath, ["--import", "tsx", "scripts/deployment-runtime.ts", "check", config, "127.0.0.1:55432/simpatik_qa"], { encoding: "utf8", timeout: 10000 });
      assert.equal(result.status, 20);
      assert.match(result.stderr, /TARGET_MISMATCH/);
      assert.doesNotMatch(result.stderr, /fixture-password|postgresql:\/\//);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("PowerShell runtime wrapper keeps command output out of its numeric exit code", () => {
  const command = ". ./deployment/lib/common.ps1; function node { $global:LASTEXITCODE = 0; Write-Output 'SYNTHETIC_READY' }; $result = Invoke-DeploymentRuntime -Action check -ConfigPath fixture -ExpectedTarget fixture; if ($result -is [array] -or $result -ne 0) { exit 42 }";
  const run = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], { encoding: "utf8", timeout: 10000 });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
});

test("buatDatabaseUrl percent-encodes database credentials", () => {
  assert.equal(
    buatDatabaseUrl({ user: "operator", password: "p@ss:word/qa", host: "127.0.0.1", port: 55432, database: "simpatik_qa" }),
    "postgresql://operator:p%40ss%3Aword%2Fqa@127.0.0.1:55432/simpatik_qa?schema=public",
  );
});

test("validasiDeploymentEnv rejects production default PostgreSQL port", () => {
  assert.throws(() => validasiDeploymentEnv({ NODE_ENV: "production", DATABASE_URL: "postgresql://operator:secret@db.internal:5432/simpatik", SESSION_SECRET: "x".repeat(32) }), /5432 tidak diizinkan oleh toolkit deployment/);
});

test("validasiDeploymentEnv accepts explicitly approved non-default target", () => {
  assert.doesNotThrow(() => validasiDeploymentEnv({ NODE_ENV: "production", DATABASE_URL: "postgresql://operator:secret@127.0.0.1:55432/simpatik_qa", SESSION_SECRET: "x".repeat(32), DEPLOYMENT_TARGET_APPROVED: "1" }));
});

test("redaksiRahasia removes credentials and secret values from diagnostics", () => {
  const safe = redaksiRahasia("DATABASE_URL=postgresql://operator:p%40ss@db.internal:5432/simpatik SESSION_SECRET=abc123 PGPASSWORD=abc123");
  assert.equal(safe.includes("p%40ss"), false);
  assert.equal(safe.includes("abc123"), false);
  assert.match(safe, /DATABASE_URL=\[REDACTED\]/);
  assert.match(safe, /SESSION_SECRET=\[REDACTED\]/);
  assert.match(safe, /PGPASSWORD=\[REDACTED\]/);
});

test("akarDeployment keeps configurable roots outside repository by default", () => {
  const roots = akarDeployment("D:\\Apps\\SIMPATIK", "D:\\Data\\SIMPATIK");
  assert.equal(roots.releaseRoot, "D:\\Apps\\SIMPATIK\\releases");
  assert.equal(roots.configRoot, "D:\\Data\\SIMPATIK\\config");
  assert.equal(roots.logRoot, "D:\\Data\\SIMPATIK\\logs");
  assert.equal(roots.backupRoot, "D:\\Data\\SIMPATIK\\backups");
});

test("klasifikasiDatabaseError maps known database failures without raw detail", () => {
  assert.equal(klasifikasiDatabaseError({ code: "P1000" }).status, "AUTHENTICATION_FAILED");
  assert.equal(klasifikasiDatabaseError({ code: "P1001" }).status, "HOST_UNREACHABLE");
  assert.equal(klasifikasiDatabaseError({ code: "P1003" }).status, "DATABASE_NOT_FOUND");
  assert.equal(klasifikasiDatabaseError({ code: "P2021" }).status, "SCHEMA_INCOMPATIBLE");
  assert.equal(klasifikasiDatabaseError(new Error("password=secret at 127.0.0.1:5432")).detail.includes("secret"), false);
});

test("gabungEnv builds DATABASE_URL and escapes Next.js dollar expansion", () => {
  const hasil = gabungEnv(
    'DATABASE_URL=postgresql://lama:rahasia@lama:5433/lama?schema=public\r\nPORT=3000\r\n',
    {
      dbHost: "db.internal",
      dbPort: "54321",
      dbName: "simpatik_prod",
      dbUser: "operator",
      dbPassword: "p$ss:w/rd",
      appPort: "3000",
      basemapUrl: "",
      basemapKedua: "",
    },
    { bolehTimpa: true },
  );
  assert.match(hasil, /^DATABASE_URL="postgresql:\/\/operator:p%24ss%3Aw%2Frd@db\.internal:54321\/simpatik_prod\?schema=public"$/m);
  assert.equal(hasil.includes("p$ss"), false);
  assert.match(hasil, /PORT=3000/);
});

test("gabungEnv preserves existing SESSION_SECRET and refuses overwrite without approval", () => {
  const awal = 'SESSION_SECRET="sudah-ada-dan-cukup-panjang-32-karakter-aman"\n';
  const hasil = gabungEnv(awal, { appPort: "3000" }, { bolehTimpa: true });
  assert.match(hasil, /sudah-ada-dan-cukup-panjang-32-karakter-aman/);
  assert.throws(() => gabungEnv("PORT=3000\n", { appPort: "3100" }, { bolehTimpa: false }), /tanpa persetujuan/);
});

test("susunEnvironment writes scrypt hash and 48-byte session secret without plaintext", async () => {
  const { susunEnvironment } = await import("../scripts/atur-environment-deploy");
  const hasil = await susunEnvironment(
    { dbHost: "127.0.0.1", dbPort: "55432", dbName: "simpatik_qa", dbUser: "qa_app", dbPassword: "sandi$rahasia", appPort: "3100", email: "admin@example.invalid", sandi: "kata-sandi-uji-123" },
    "",
  );
  assert.match(hasil, /^ADMIN_PASSWORD_HASH="scrypt:32768:8:3:[0-9a-f]{32}:[0-9a-f]{128}"$/m);
  assert.match(hasil, /^SESSION_SECRET="[0-9a-f]{96}"$/m);
  assert.equal(hasil.includes("kata-sandi-uji-123"), false);
  assert.equal(hasil.includes("sandi$rahasia"), false);
});

test("susunEnvironment keeps an existing session secret instead of regenerating it", async () => {
  const { susunEnvironment } = await import("../scripts/atur-environment-deploy");
  const awal = 'SESSION_SECRET="jangan-diganti-0123456789abcdef0123456789abcdef"\n';
  const hasil = await susunEnvironment({ appPort: "3100", email: "admin@example.invalid", sandi: "kata-sandi-uji-123" }, awal);
  assert.match(hasil, /jangan-diganti-0123456789abcdef0123456789abcdef/);
});

test("wizard dry-run does not prompt or write; apply without confirmation is denied", () => {
  const dir = mkdtempSync(join(tmpdir(), "simpatik deploy "));
  const output = join(dir, ".env");
  try {
    const args = ["-NoProfile", "-NonInteractive", "-File", "deployment/atur-environment.ps1", "-OutputPath", output];
    for (const [flags, expected] of [[[], 10], [["-Apply"], 40]] as const) {
      const run = spawnSync("powershell.exe", [...args, ...flags], { encoding: "utf8", timeout: 10000 });
      assert.equal(run.status, expected, `${run.stdout}\n${run.stderr}`);
      assert.equal(existsSync(output), false);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("wizard refuses an existing config without -Force before prompting for secrets", () => {
  const dir = mkdtempSync(join(tmpdir(), "simpatik deploy "));
  const output = join(dir, ".env");
  writeFileSync(output, "SENTINEL=keep\n");
  try {
    const run = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-File", "deployment/atur-environment.ps1", "-OutputPath", output, "-Apply", "-ConfirmApproval"], { encoding: "utf8", timeout: 10000 });
    assert.equal(run.status, 40, `${run.stdout}\n${run.stderr}`);
    assert.match(run.stderr, /-Force/);
    assert.equal(readFileSync(output, "utf8"), "SENTINEL=keep\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("wizard CLI writes only approved external config, preserving existing files without force", () => {
  const dir = mkdtempSync(join(tmpdir(), "simpatik deploy "));
  const output = join(dir, ".env");
  const data = { dbHost: "127.0.0.1", dbPort: "55432", dbName: "simpatik_qa", dbUser: "qa_app", dbPassword: "fixture$p:ss", appPort: "3100", email: "admin@example.invalid", sandi: "fixture-admin-pass" };
  const initial = '# catatan operator\nSESSION_SECRET="' + "a".repeat(48) + '"\nADMIN_PASSWORD="fixture-old-pass"\n';
  const run = (target: string, input: string, ...flags: string[]) => spawnSync(process.execPath, ["--import", "tsx", "scripts/atur-environment-deploy.ts", "--stdin", "--output", target, ...flags], { input, encoding: "utf8", timeout: 10000 });
  const approval = ["--apply", "--confirm-approval"];
  try {
    assert.equal(run(output, JSON.stringify(data), "--apply").status, 40);
    assert.equal(run(".env.toolkit-test-never-write", JSON.stringify(data), ...approval).status, 20);
    assert.equal(existsSync(output), false);
    const invalid = run(output, "invalid-fixture-admin-pass", ...approval);
    assert.equal(invalid.status, 20);
    assert.doesNotMatch(invalid.stdout + invalid.stderr, /fixture-admin-pass/);
    assert.equal(run(output, JSON.stringify({ ...data, dbPort: "5432" }), ...approval).status, 20);
    assert.equal(existsSync(output), false);
    const created = run(output, JSON.stringify(data), ...approval);
    assert.equal(created.status, 0);
    const env = parseEnv(readFileSync(output, "utf8"));
    assert.match(env.DATABASE_URL ?? "", /fixture%24p%3Ass/);
    assert.match(env.ADMIN_PASSWORD_HASH ?? "", /^scrypt:/);
    assert.doesNotMatch(created.stdout + created.stderr, /fixture|postgresql:\/\/|scrypt:|SESSION_SECRET/i);
    writeFileSync(output, initial);
    assert.equal(run(output, JSON.stringify(data), ...approval).status, 40);
    assert.equal(readFileSync(output, "utf8"), initial);
    const replaced = run(output, JSON.stringify(data), ...approval, "--force");
    assert.equal(replaced.status, 0);
    const text = readFileSync(output, "utf8");
    assert.match(text, /^# catatan operator$/m);
    assert.equal(parseEnv(text).SESSION_SECRET, "a".repeat(48));
    assert.doesNotMatch(text, /fixture-old-pass|fixture-admin-pass/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("wizard script takes the password through masked input, never through argv", () => {
  const source = readFileSync("deployment/atur-environment.ps1", "utf8");
  assert.match(source, /AsSecureString|Read-Host/);
  assert.doesNotMatch(source, /param\([\s\S]*\$Password/);
  assert.doesNotMatch(source, /Write-Host\s+\$sandi|Write-Output\s+\$sandi/i);
});

test("stop script accepts explicit 3101 or 3102 port argument", () => {
  const source = readFileSync("scripts/hentikan-dev.mjs", "utf8");
  assert.match(source, /process\.argv\.slice\(2\)/);
  assert.match(source, /3101/);
  assert.match(source, /3102/);
  assert.match(source, /Port harus 3101 atau 3102/);
});

test("setup:dev uses a guarded runner without migration or seed", async () => {
  const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(packageJson.scripts["setup:dev"], "node scripts/setup-dev.mjs");
  const { setupDev } = await import("../scripts/setup-dev.mjs");
  const calls: string[] = [];
  const status = setupDev({ root: "D:/synthetic-no-lock", hasDevLock: () => false, run: (command: string, args: string[]) => { calls.push([command, ...args].join(" ")); return { status: 0 }; } });
  assert.equal(status, 0);
  assert.deepEqual(calls, ["npm ci --include=dev", "npm run db:generate", "npm run data:contoh"]);
  assert.doesNotMatch(calls.join(" "), /db:migrate|db:seed|migrate deploy|prisma db push/);
});

test("setup:dev Windows runner invokes npm CLI through node without shell", () => {
  const source = readFileSync("scripts/setup-dev.mjs", "utf8");
  assert.match(source, /process\.execPath/);
  assert.match(source, /npm-cli\.js/);
  assert.match(source, /dirname\(process\.execPath\)/);
  assert.doesNotMatch(source, /npm\.cmd/);
  assert.doesNotMatch(source, /shell:\s*true/);
});

test("setup:dev refuses an active Next dev lock before npm ci", async () => {
  const { setupDev } = await import("../scripts/setup-dev.mjs");
  let called = false;
  const status = setupDev({ root: "D:/synthetic-lock", hasDevLock: () => true, run: () => { called = true; return { status: 0 }; } });
  assert.equal(status, 20);
  assert.equal(called, false);
});

test("PowerShell preflight runs read-only and never bypasses execution policy", () => {
  const source = readFileSync("deployment/periksa-server.ps1", "utf8");
  assert.match(source, /ReadOnly = \$true/);
  assert.doesNotMatch(source, /Set-ExecutionPolicy|ExecutionPolicy\s+Bypass|netsh\s+advfirewall\s+set|Stop-Service|Remove-Item|Start-Service/);
  const run = spawnSync("powershell", ["-NoProfile", "-File", "deployment/periksa-server.ps1"], { encoding: "utf8", timeout: 30000 });
  assert.equal(run.status, 10, `${run.stdout}\n${run.stderr}`);
  assert.match(run.stdout, /NetworkScan: SKIPPED/);
});

test("database checker rejects 5432 and accepts only explicit disposable QA target", () => {
  const reject = spawnSync("powershell", ["-NoProfile", "-File", "deployment/periksa-database.ps1", "-DatabaseUrl", "postgresql://user:secret@127.0.0.1:5432/app"], { encoding: "utf8", timeout: 30000 });
  assert.notEqual(reject.status, 0);
  assert.match(reject.stderr, /Port 5432 ditolak/);
  const qa = spawnSync("powershell", ["-NoProfile", "-File", "deployment/periksa-database.ps1", "-DatabaseUrl", "postgresql://user:secret@127.0.0.1:55432/simpatik_qa", "-QaOnly"], { encoding: "utf8", timeout: 30000 });
  assert.equal(qa.status, 10, `${qa.stdout}\n${qa.stderr}`);
  assert.match(qa.stdout, /127\.0\.0\.1:55432\/simpatik_qa/);
  assert.doesNotMatch(qa.stdout, /secret/);
});

test("lifecycle modules default to dry-run and require explicit approval", () => {
  const modules = [
    "siapkan-aplikasi.ps1",
    "siapkan-database.ps1",
    "pasang-service.ps1",
    "backup-database.ps1",
    "update-aplikasi.ps1",
    "rollback-aplikasi.ps1",
  ];
  for (const module of modules) {
    const source = readFileSync(`deployment/${module}`, "utf8");
    assert.match(source, /Require-ApplyApproval/);
    assert.doesNotMatch(source, /ExecutionPolicy\s+Bypass|Set-ExecutionPolicy|netsh\s+advfirewall\s+set|Stop-Service|Remove-Service/);
  }
  const dryRun = spawnSync("powershell", ["-NoProfile", "-File", "deployment/siapkan-aplikasi.ps1", "-ReleaseRoot", "D:\\SIMPATIK-TEST\\releases", "-DataRoot", "D:\\SIMPATIK-TEST\\data"], { encoding: "utf8", timeout: 30000 });
  assert.equal(dryRun.status, 10, `${dryRun.stdout}\n${dryRun.stderr}`);
  assert.match(dryRun.stdout, /DRY_RUN/);
  const denied = spawnSync("powershell", ["-NoProfile", "-File", "deployment/siapkan-aplikasi.ps1", "-Apply"], { encoding: "utf8", timeout: 30000 });
  assert.equal(denied.status, 40, `${denied.stdout}\n${denied.stderr}`);
  assert.match(denied.stderr, /ConfirmApproval/);
});

test("rollback module refuses database rollback", () => {
  const result = spawnSync("powershell", ["-NoProfile", "-File", "deployment/rollback-aplikasi.ps1", "-DatabaseRollback"], { encoding: "utf8", timeout: 30000 });
  assert.equal(result.status, 40, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stderr, /database rollback/i);
});
