import assert from "node:assert/strict";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";

const ROOT = "D:\\SIMPATIK-QA";

export function assertQaTarget(env, marker) {
  assert.equal(env.QA_SANDBOX, "1", "QA_SANDBOX must be 1");
  assert.equal(env.QA_DATABASE_NAME, "simpatik_qa");
  assert.equal(env.QA_DATABASE_PORT, "55432");
  assert.ok(env.QA_RUN_ID, "QA_RUN_ID missing");
  assert.ok(env.DATABASE_URL, "DATABASE_URL missing");
  const url = new URL(env.DATABASE_URL);
  assert.equal(url.protocol, "postgresql:");
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "55432");
  assert.equal(url.pathname, "/simpatik_qa");
  assert.ok(["qa_admin", "qa_app"].includes(url.username), "unexpected role");
  assert.equal(url.searchParams.get("schema"), "public");
  for (const key of url.searchParams.keys())
    assert.ok(["schema", "connection_limit"].includes(key), `unexpected query key ${key}`);

  assert.equal(marker.kind, "simpatik-disposable-qa-v1");
  assert.equal(marker.runId, env.QA_RUN_ID);
  assert.equal(path.resolve(env.QA_DATA_DIR).toLowerCase(), path.resolve(marker.dataDir).toLowerCase());
  const relative = path.relative(ROOT, marker.dataDir);
  assert.ok(relative && !relative.startsWith("..") && !path.isAbsolute(relative), "data dir outside QA root");
  return url;
}

export function verifyOwnedDirectory(root, env) {
  assert.ok(!lstatSync(root).isSymbolicLink(), "QA root must not be a symlink");
  assert.equal(path.resolve(realpathSync(root)).toLowerCase(), path.resolve(root).toLowerCase());
  const marker = JSON.parse(readFileSync(path.join(root, "ownership.json"), "utf8").replace(/^﻿/, ""));
  assertQaTarget(env, marker);
  return marker;
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const env = process.env;
  const root = path.resolve(env.QA_DATA_DIR ?? "");
  const marker = verifyOwnedDirectory(root, env);
  console.log(`QA DB guard passed: ${env.QA_DATABASE_NAME} on ${marker.host}:${env.QA_DATABASE_PORT}, run ${marker.runId}.`);
}
