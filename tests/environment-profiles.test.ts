import assert from "node:assert/strict";
import test from "node:test";
import { diagnosticEnvironment, profileFromEnv, projectChildEnvironment, validateEnvironmentProfile } from "../scripts/lib/environment-profiles";

test("profiles separate development test and production", () => {
  assert.equal(profileFromEnv({ NODE_ENV: "production" }), "production");
  assert.equal(profileFromEnv({ NODE_ENV: "test" }), "test");
  assert.equal(profileFromEnv({ NODE_ENV: "development" }), "development");
  assert.equal(profileFromEnv({ QA_RUN_ID: "synthetic" }), "test");
});

test("all profiles reject PostgreSQL port 5432", () => {
  assert.throws(() => validateEnvironmentProfile("development", { DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/db" }), /5432/);
  assert.throws(() => validateEnvironmentProfile("test", { DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/db" }), /5432/);
  assert.throws(() => validateEnvironmentProfile("production", { DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/db", SESSION_SECRET: "x".repeat(32) }), /5432/);
});

test("child environment excludes inherited database and secret process variables", () => {
  const child = projectChildEnvironment({ DATABASE_URL: "postgresql://qa@127.0.0.1:55432/qa", SESSION_SECRET: "local" }, { DATABASE_URL: "postgresql://old@127.0.0.1:5432/old", PGPASSWORD: "secret", PATH: "path" });
  assert.equal(child.DATABASE_URL, "postgresql://qa@127.0.0.1:55432/qa");
  assert.equal(child.PGPASSWORD, undefined);
  assert.equal(child.PATH, "path");
});

test("diagnostics redact credentials", () => {
  const text = diagnosticEnvironment({ DATABASE_URL: "postgresql://user:secret@127.0.0.1:55432/qa", SESSION_SECRET: "secret-value" });
  assert.doesNotMatch(text, /secret/);
  assert.match(text, /REDACTED/);
});
