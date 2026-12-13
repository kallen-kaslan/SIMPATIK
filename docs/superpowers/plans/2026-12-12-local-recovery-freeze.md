# Local Recovery Freeze Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish one verified local recovery candidate, remove stale QA runner ambiguity, run serial full regression against disposable PostGIS, capture UI evidence, and prepare a freeze record without touching production assets.

**Architecture:** Keep application candidate at `D:\SIMPATIK-QA\simpatik-qa-01\application-candidate-v102-fresh`. Use existing isolated QA PostgreSQL/PostGIS at `127.0.0.1:55432/simpatik_qa`; never use port 5432. Keep mock browser tests, DB backend tests, and real-DB browser tests in separate commands. Run outage test alone because it intentionally stops the disposable database.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript, Prisma 6.19.0, Playwright, Node test runner, PostgreSQL/PostGIS QA.

**Spec:** `docs/development/pre-deployment-baseline-recovery.md`, `docs/development/functional-parity-matrix.md`, and original product addendum in session context.

## Global Constraints

- Do not access or modify office server.
- Do not connect to PostgreSQL port 5432.
- Use only disposable QA target `127.0.0.1:55432/simpatik_qa`.
- Do not run migration, reset, seed, or db push against existing operational database.
- Do not modify frozen release archive.
- Do not commit, push, rewrite Git history, create remote, or publish repository.
- Use synthetic accounts and fixtures only.
- Keep credentials out of reports and release files.
- Stop only processes started by this work.

## Review Focus

- DB outage during another mutating test must never contaminate product workflow results; run outage separately and verify recovery.
- DB browser runner must target one explicit local port and not depend on stale hardcoded port; test config and suite base URLs must agree.
- Empty basemap configuration must render local no-basemap mode without external requests; synthetic road/satellite configuration must remain opt-in.
- Account CLI must accept exactly five-character passwords, mask interactive input, and preserve last-account safeguards.
- Stop script must terminate only listeners on requested `3101`, `3102`, or legacy `3000`, and reject other ports.

---

### Task 1: Candidate baseline and runner audit

**Files:**
- Read: `package.json`, `scripts/akun-cli.ts`, `scripts/hentikan-dev.mjs`, `qa/playwright-db.config.mjs`, `qa/tests/*-db.spec.mjs`
- Modify only if required: `qa/playwright-db.config.mjs`, affected DB suite base URL declarations
- Test: `tests/account-cli-menu.test.ts`, `tests/deployment-toolkit.test.ts`, `qa/runner-boundaries.test.mjs`

**Interfaces:**
- Produces one explicit DB preview port contract, default `3102` for existing candidate preview.
- Preserves `npm run akun`, `npm run stop -- 3101`, `npm run stop -- 3102` interfaces.

- [ ] Step 1: Inspect candidate files and active listeners; confirm QA DB is only `127.0.0.1:55432` and preview is local.
- [ ] Step 2: Run focused CLI, stop, and runner-boundary tests; record pass/fail before edits.
- [ ] Step 3: If stale `3101` declarations cause an actual runner mismatch, make the smallest config-only correction to use `QA_BASE_URL` with default `http://127.0.0.1:3102`; otherwise preserve current files.
- [ ] Step 4: Re-run focused tests and verify exact expected behavior.

### Task 2: Full deterministic regression

**Files:**
- No product source changes.
- Test outputs: `qa-artifacts/`, temporary logs outside source.

**Interfaces:**
- Uses candidate package scripts and existing QA runners.
- Uses only disposable PostGIS identity verified by `qa/db-runner.mjs`.

- [ ] Step 1: Run `npm test` and `npm run typecheck`.
- [ ] Step 2: Run backend suites serially: `qa-db-integration`, parity, reliability, and performance.
- [ ] Step 3: Run mock/browser Playwright suites with `qa/playwright.config.mjs`.
- [ ] Step 4: Run real-DB Playwright suites with corrected DB config, excluding outage test.
- [ ] Step 5: Run outage readiness suite alone; verify DB restarts and `/api/status` returns HTTP 200 afterward.
- [ ] Step 6: Run product workflow E2E suites serially, excluding outage test; isolate any failure and rerun that scenario.

### Task 3: Visual and runtime evidence

**Files:**
- Test outputs only: screenshots and logs under candidate QA artifact directory.

**Interfaces:**
- Preview URL: `http://127.0.0.1:3102`.
- Synthetic no-basemap mode is valid when map tile environment variables are empty.

- [ ] Step 1: Check preview `/api/status` and confirm `siap`, version `1.0.1`, storage `postgis`.
- [ ] Step 2: Use browser automation against local preview with synthetic account/data only.
- [ ] Step 3: Capture screenshots for workspace empty state, populated map/table state, selected inspection state, and no-basemap fallback.
- [ ] Step 4: Inspect console errors, failed network requests, map canvas, marker count, line/label overlays, attribution, and responsive layout.
- [ ] Step 5: Compare evidence against supplied reference screenshot; record real-provider parity as unverified if providers remain unset.

### Task 4: Freeze evidence and handover

**Files:**
- Modify: `docs/development/local-recovery-freeze-report.md`
- Read: `docs/development/product-owner-preview-handover.md`

**Interfaces:**
- Report contains exact commands, counts, preview URL, QA identity without credentials, screenshot paths, known gaps, and prohibited production actions.

- [ ] Step 1: Write report only after verification commands finish.
- [ ] Step 2: Include separate counts for unit, typecheck, backend, mock browser, DB browser, product workflow, map/WebGL, and outage recovery.
- [ ] Step 3: Include SHA-256 only for candidate evidence if generated; do not overwrite frozen archive.
- [ ] Step 4: Mark candidate as locally freeze-ready only if all required isolated suites pass and preview health remains 200.
- [ ] Step 5: Leave candidate preview running only if it was already started by this work; otherwise do not claim ownership of external process.

## Verification

Success requires exact command output showing no failed tests, HTTP 200 after outage recovery, no requests to office hosts or port 5432, and a report that distinguishes synthetic basemap proof from real-provider visual parity.
