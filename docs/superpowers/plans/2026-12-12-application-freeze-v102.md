# Application Freeze V1.0.2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Synchronize canonical release metadata to V1.0.2 and produce a sanitized repository-ready source, setup handover, clean-clone procedure, and fingerprint without Git publication or production access.

**Architecture:** Modify metadata/docs only in `D:\SIMPATIK-CANONICAL`; preserve application behavior and all existing test runners. Build a separate sanitized snapshot outside canonical, verify allowlist and secrets, then record SHA-256 and handover evidence.

**Tech Stack:** Next.js 16.4.6, TypeScript, Prisma 6.19.0, Node test runner, PowerShell deployment scripts.

**Spec:** User-approved “SIMPATIK — Application Freeze & Clean Repository Preparation” scope in session context.

## Global Constraints

- Canonical source is `D:\SIMPATIK-CANONICAL`.
- Release identity is V1.0.2.
- Do not change application behavior or reopen feature work.
- Do not run Git init, commit, push, remote creation, or publication.
- Do not access office server, PostgreSQL port 5432, existing operational database, or frozen V1.0.1 archive.
- Do not include credentials, actual environment files, operational data, database files, logs, screenshots of operations, `node_modules`, `.next`, `.venv`, or QA runtime artifacts in sanitized snapshot.
- Preserve synthetic fixtures, Prisma schema/migrations, parser assets, source, tests, and deployment toolkit.
- Do not run `npm audit fix --force`.

## Review Focus

- Version must agree in package metadata, status API, changelog, and handover docs.
- Snapshot allowlist must omit secrets and generated files while retaining runtime inputs.
- Quickstart commands must match actual package scripts and guards.
- Clean-clone procedure must distinguish migration against disposable QA from existing databases.
- Deployment docs must remain configuration-driven and not reveal office infrastructure.

---

### Task 1: Version metadata synchronization

**Files:**
- Modify: `package.json`, `CHANGELOG.md`, `README.md`, `docs/development/*` version references only.
- Test: existing status/version and release inventory tests; add targeted metadata test if needed.

- [ ] Inspect all current `1.0.1`, `V1.0.1`, and release-version references.
- [ ] Write a failing targeted assertion for package/status/changelog agreement if no existing test covers it.
- [ ] Change only metadata/docs to `1.0.2`; do not alter runtime behavior.
- [ ] Run targeted tests, typecheck, and build.

### Task 2: Repository-ready documentation and procedures

**Files:**
- Create/modify: `README.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `SECURITY.md`, `docs/development/clean-clone-v102.md`, `docs/development/repository-ready-v102.md`.

- [ ] Document exact quickstart: clone, `npm run setup:dev`, `npm run dev`.
- [ ] Document prerequisites, QA 55432 guard, account CLI, stop, build, tests, migrations only on disposable/approved targets.
- [ ] Document clean-clone acceptance stages and timing measurement without claiming an unmeasured 10–25 minute target.
- [ ] Document deployment toolkit entry points without office access or hardcoded infrastructure.
- [ ] Add dependency vulnerability blocker and no-force-fix policy.

### Task 3: Sanitized snapshot and fingerprint

**Files:**
- Create: separate snapshot directory `D:\SIMPATIK-V1.0.2-snapshot`.
- Modify: canonical fingerprint and inventory docs only.

- [ ] Copy allowlisted source/runtime inputs from canonical.
- [ ] Exclude `.env`, `.git`, node_modules, `.next`, `.venv`, database files, logs, QA artifacts, credentials, and operational screenshots.
- [ ] Run secret scan and staged-file-equivalent inventory over snapshot.
- [ ] Generate SHA-256 manifest and verify every listed file.
- [ ] Verify snapshot extraction/readability without modifying canonical.

### Task 4: Freeze handover

**Files:**
- Modify: `docs/development/canonical-freeze-report.md`, `docs/development/canonical-freeze-marker.md`.

- [ ] Record exact targeted verification results and version 1.0.2.
- [ ] Record snapshot path, fingerprint path, allowlist exclusions, quickstart, and remaining blockers.
- [ ] Mark source repository-ready but not Git-published.
- [ ] Stop after handover; no commit/push/deployment.
