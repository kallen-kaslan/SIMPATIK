# Toolkit Environment Management V1.0.2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend existing deployment/setup toolkit for separated development, QA, and production configuration with idempotent setup, safe diagnostics, existing-config reuse simulation, and Maintenance Center handover without touching frozen application behavior or office infrastructure.

**Architecture:** Keep toolkit logic in existing `scripts/` and `deployment/` boundaries. Add pure configuration planning/validation functions, guarded filesystem actions, redacted diagnostics, and dry-run-by-default maintenance commands. Test all production/office behavior with synthetic paths and URLs only.

**Tech Stack:** Node.js 24, TypeScript/tsx, PowerShell, Prisma, Node test runner.

**Spec:** User-approved “ADDENDUM — Automated Environment Management & Setup Simplification” in session context.

## Global Constraints

- Do not modify frozen application behavior.
- Do not access `E:\website\SIMPATIK`, office server, PostgreSQL port 5432, existing operational database, Git, remote, or publication.
- Use only synthetic paths and disposable QA port 55432 in tests.
- Never print secrets, credential values, actual environment, infrastructure paths, or database URLs with credentials.
- Preserve existing valid configuration and secrets during update planning.
- Migration/reset/seed/push require explicit approval and disposable-target identity.
- Existing server update is simulation only.
- No `npm audit fix --force`.

## Review Focus

- Environment files from one mode must never silently leak into another mode; test env projection excludes inherited datasource/PG secrets.
- Setup must be idempotent when QA config and generated client already exist; test no unnecessary database provisioning.
- Wrong database host/port/name/ownership must fail before any mutation; test 5432 and target mismatch.
- Diagnostics and errors must redact URL passwords, hashes, session secrets, and admin passwords.
- Rollback/update planning must preserve previous config and refuse database rollback operations.

---

### Task 1: Environment profiles and prerequisite diagnostics

**Files:**
- Modify: `scripts/lib/deployment-config.ts`, `scripts/setup-dev.mjs` only as needed.
- Create: `scripts/lib/environment-profiles.ts`, `tests/environment-profiles.test.ts`.

- [ ] Write failing tests for `development`, `test`, and `production` profile projection, required fields, 5432 rejection, and redaction.
- [ ] Implement pure profile functions with exact signatures documented in tests.
- [ ] Verify inherited `.env`/PG variables are excluded from child environments.
- [ ] Run focused tests and existing deployment toolkit tests.

### Task 2: Idempotent setup planning and wizard modes

**Files:**
- Modify: `scripts/setup-dev.mjs`, `scripts/atur-environment-deploy.ts`.
- Create: `scripts/setup-plan.ts`, `tests/setup-plan.test.ts`.

- [ ] Write failing tests for no-config guidance, existing QA reuse, invalid target rejection, idempotent rerun, masked admin input contract, and no hidden migration/seed.
- [ ] Implement `buatRencanaSetup`, `validasiQaTarget`, and `susunSetupActions` as dry-run planning functions.
- [ ] Make `setup:dev` report specific missing config/prerequisite messages and reuse validated QA configuration.
- [ ] Require explicit approval for migration/fixture writes; preserve existing session secret/hash.
- [ ] Run focused and full unit tests.

### Task 3: Update/repair/diagnostics/rollback toolkit

**Files:**
- Modify: existing `deployment/update.ps1`, `deployment/rollback.ps1`, `deployment/lib/common.ps1` only if present and needed.
- Create: `deployment/diagnose.ps1`, `deployment/repair-config.ps1`, `tests/maintenance-toolkit.test.ts`, `docs/development/maintenance-toolkit-v102.md`.

- [ ] Write failing tests for mode selection (`setup`, `update`, `repair`, `diagnose`, `rollback`), dry-run defaults, external config reuse, previous-version preservation, and secret redaction.
- [ ] Implement simulation-safe entry points; no office path/network assumptions.
- [ ] Ensure update planning reuses existing valid runtime/migration config and reports newly required variables.
- [ ] Ensure rollback refuses database rollback and only plans release/config restoration.
- [ ] Run PowerShell tests and full toolkit suite.

### Task 4: Repository-ready environment and acceptance docs

**Files:**
- Modify: `.env.example`, `README.md`, `DEPLOYMENT.md`, `SECURITY.md`, `docs/development/clean-clone-v102.md`, `docs/development/repository-ready-v102.md`.
- Create: `docs/development/toolkit-acceptance-v102.md`.

- [ ] Document environment separation, QA existing reuse, manual configuration alternative, masked account setup, provider profiles, and approval gates.
- [ ] Document Maintenance Center integration contract at `E:\website\SIMPATIK` without accessing it.
- [ ] Document actual command inventory and clean-clone measured results.
- [ ] Run secret/allowlist scan and targeted docs consistency checks.

### Task 5: Final targeted validation

**Files:**
- No application core changes.
- Test outputs remain excluded runtime artifacts.

- [ ] Run unit/toolkit/typecheck/build affected by toolkit changes.
- [ ] Run QA target identity checks only against disposable `127.0.0.1:55432`.
- [ ] Run dry-run setup/update/repair/diagnose/rollback simulations.
- [ ] Record exact counts, timings, blockers, and unchanged application regression evidence.
- [ ] Stop at toolkit handover; do not commit, push, publish, or deploy.
