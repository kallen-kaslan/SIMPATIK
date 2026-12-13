import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RELEASE_EXCLUDES, collectReleaseFiles, isMainModule } from "../scripts/siapkan-release";

test("release allowlist omits unknown files, runtime data and nested credentials", () => {
  const root = mkdtempSync(join(tmpdir(), "release-allowlist-test-"));
  try {
    for (const name of ["package.json", "notes-private.txt", "data/users.json", "src/lib/peta.ts", "src/.env", "src/private.pem", "deployment/runtime.env", "qa/isolation.mjs"]) {
      const path = join(root, name);
      mkdirSync(join(path, ".."), { recursive: true });
      writeFileSync(path, "synthetic fixture");
    }
    assert.deepEqual(collectReleaseFiles(root), ["package.json", "src/lib/peta.ts"]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("Windows script path dikenali sebagai main module", () => {
  assert.equal(isMainModule("D:\\repo\\scripts\\siapkan-release.ts", "file:///D:/repo/scripts/siapkan-release.ts"), true);
});

test("release inventory includes runtime inputs and excludes secrets and operational data", () => {
  const files = collectReleaseFiles(process.cwd());
  assert.ok(files.includes("package.json"));
  assert.ok(files.includes("package-lock.json"));
  assert.ok(files.includes("src/lib/peta.ts"));
  assert.ok(files.includes("deployment/README.md"));
  assert.ok(files.includes("docs/deployment/security-dependencies-2026-12-10.md"));
  assert.ok(!files.some((file) => RELEASE_EXCLUDES.some((pattern) => pattern.test(file))));
  assert.ok(!files.includes("travo.xlsx"));
  assert.ok(!files.includes("SIMPATIK.txt"));
  assert.ok(!files.some((file) => file.startsWith(".git/")));
  assert.ok(!files.some((file) => file.startsWith(".venv/")));
});
