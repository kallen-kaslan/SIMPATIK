# Final Canonical Source and Basemap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce one sanitized canonical source at `D:\SIMPATIK-CANONICAL`, restore local development road/satellite raster basemaps with MapLibre + deck.gl where provider terms permit, and prove all documented workflows against disposable QA infrastructure.

**Architecture:** Selectively copy source from the validated recovery candidate into a new directory, never overlaying the old main source. Keep provider URLs in local development environment only, preserve strict CSP and no-basemap fallback, and use existing disposable PostgreSQL/PostGIS port 55432 with an explicit guard against 5432. Run product, DB, outage, map, and browser validation serially.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript, MapLibre GL, deck.gl, Prisma 6.19, PostgreSQL/PostGIS, Playwright.

**Spec:** User-approved “SIMPATIK — Final Canonical Source & Basemap Restoration” scope in session context; `docs/deployment/basemap-policy-v1.0.1.md`; `docs/development/local-recovery-freeze-report.md`.

## Global Constraints

- Source is `D:\SIMPATIK-QA\simpatik-qa-01\application-candidate-v102-fresh`.
- Target is `D:\SIMPATIK-CANONICAL`.
- Never copy `.env`, `.git`, `node_modules`, `.next`, `.venv`, database files, credentials, logs, test-results, or QA artifacts.
- Never access PostgreSQL port 5432, office server, or existing operational database.
- Never delete or overwrite old projects, frozen archive, or database files.
- Never commit, push, publish, create remote, or deploy.
- Keep MapLibre + deck.gl and existing business rules.
- Provider activation is development-only and must use synthetic data.
- No secrets in `NEXT_PUBLIC_*`.

## Review Focus

- Selective copy must include every runtime/migration/test/deployment input but no credentials or generated artifacts.
- Development must fail closed when datasource resolves to port 5432.
- OSM road and Esri imagery must retain required attribution and coordinate ordering `{z}/{x}/{y}` vs `{z}/{y}/{x}`.
- CSP must admit only configured tile origins, not global wildcards.
- Outage test must run alone and DB must recover before later suites.

---

### Task 1: Provider and source inventory

**Files:**
- Read: official OSM tile policy, official Esri World Imagery item/service docs, candidate basemap policy.
- Create: `docs/development/canonical-inventory.md` in target after copy.

- [ ] Verify OSM development preview usage, attribution, CORS, caching/rate constraints.
- [ ] Verify Esri World Imagery development preview usage, attribution, tile order, CORS, caching/rate constraints.
- [ ] Fingerprint candidate package lock, migrations, source allowlist, and test harness.

### Task 2: Sanitized canonical selective copy

**Files:**
- Copy allowlist: `src`, `public`, `prisma`, `scripts`, `qa`, `tests`, `deployment`, `docs`, root runtime/config/documentation files.
- Exclude all generated/runtime/private paths from Global Constraints.

- [ ] Verify target parent and target absence or emptiness.
- [ ] Copy allowlisted files only.
- [ ] Generate inventory and SHA-256 source fingerprint without creating release archive.
- [ ] Prove no `.env`, `.git`, `node_modules`, `.next`, `.venv`, credentials, logs, test-results, or qa-artifacts exist.

### Task 3: Development safety and two-style basemap

**Files:**
- Modify in canonical: development launcher/setup guard and documentation only as required.
- Create local untracked `.env.development.local` only if provider terms pass.
- Test: existing basemap/CSP/runtime tests plus new guard test.

- [ ] Write failing test that development rejects PostgreSQL port 5432 before starting Next.
- [ ] Implement minimal guard preserving QA 55432 and empty-DB JSON behavior only where existing development contract permits.
- [ ] Configure OSM road and Esri imagery development-only values with official attribution, no secret.
- [ ] Verify strict CSP contains only OSM and Esri configured origins.
- [ ] Verify no-basemap remains valid when provider values are absent.

### Task 4: Install and isolated validation

**Files:**
- Generated only: `node_modules`, `.next`, Playwright results in canonical; excluded from source inventory.

- [ ] Run `npm ci --include=dev`, Prisma generate, typecheck, unit tests, and build.
- [ ] Run backend PostGIS regression on authorized disposable QA 55432.
- [ ] Run DB/browser/product E2E with isolated fixture lifecycle.
- [ ] Run outage suite alone and verify recovery HTTP 200.
- [ ] Run road/satellite, CSP, tile outage, WebGL loss, and WebGL-disabled tests.

### Task 5: Canonical preview and handover

**Files:**
- Create: `docs/development/canonical-product-owner-handover.md`.
- Create screenshots under a generated evidence directory excluded from source inventory.

- [ ] Start one canonical preview on a verified free local port using QA 55432 only.
- [ ] Verify source process cwd is `D:\SIMPATIK-CANONICAL`.
- [ ] Capture roadmap, satellite, selected inspection, line/labels, tooltip, 2.5D, and no-basemap fallback evidence.
- [ ] Document URL, source path, commands, QA login, fixtures, exact test counts, provider status, and real blockers.
- [ ] Keep preview available for product-owner acceptance; do not freeze/archive/publish.
