import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { validasiDevDatabase } from "../scripts/lib/konfigurasi-dev";

test("development rejects PostgreSQL port 5432 before startup", () => {
  assert.throws(
    () => validasiDevDatabase({ NODE_ENV: "development", DATABASE_URL: "postgresql://user:pass@127.0.0.1:5432/simpatik" }),
    /5432/,
  );
});

test("development accepts verified disposable QA port 55432", () => {
  assert.doesNotThrow(() => validasiDevDatabase({ NODE_ENV: "development", DATABASE_URL: "postgresql://user:pass@127.0.0.1:55432/simpatik_qa" }));
});

test("development launcher uses absolute Node executable path without shell", () => {
  const source = readFileSync("scripts/dev-runtime.ts", "utf8");
  assert.match(source, /process\.execPath/);
  assert.match(source, /path\.resolve/);
  assert.match(source, /shell:\s*false/);
});
