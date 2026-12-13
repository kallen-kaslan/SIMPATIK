import assert from "node:assert/strict";
import test from "node:test";
import { buatRencanaSetup, setupActions, validateQaTarget } from "../scripts/setup-plan";

const qa = "postgresql://qa:secret@127.0.0.1:55432/simpatik_qa?schema=public";

test("reuse valid QA is idempotent and does not provision or migrate", () => {
  const first = buatRencanaSetup({ mode: "reuse-qa", databaseUrl: qa, qaApproved: true });
  const second = buatRencanaSetup({ mode: "reuse-qa", databaseUrl: qa, qaApproved: true });
  assert.deepEqual(second, first);
  assert.equal(first.mutatesDatabase, false);
  assert.doesNotMatch(setupActions(first).join(" "), /create database|migration|seed|push/i);
});

test("wrong target and port 5432 are rejected", () => {
  assert.throws(() => validateQaTarget("postgresql://u:p@127.0.0.1:5432/private"), /55432/);
  assert.throws(() => validateQaTarget("postgresql://u:p@office.internal:55432/qa"), /loopback/);
});

test("new QA mutations require explicit approval", () => {
  const dry = buatRencanaSetup({ mode: "new-qa", databaseUrl: qa, qaApproved: true });
  assert.equal(dry.mutatesDatabase, false);
  const approved = buatRencanaSetup({ mode: "new-qa", databaseUrl: qa, qaApproved: true, migrateApproved: true, fixturesApproved: true });
  assert.equal(approved.mutatesDatabase, true);
  assert.match(approved.actions.join(" "), /approved migration/);
});

test("manual mode gives configuration guidance without database mutation", () => {
  const plan = buatRencanaSetup({ mode: "manual" });
  assert.equal(plan.mutatesDatabase, false);
  assert.match(plan.actions.join(" "), /.env.example/);
});
