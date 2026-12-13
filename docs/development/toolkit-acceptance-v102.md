# Toolkit Acceptance V1.0.2

Date: 2026-12-13
Canonical: `D:\SIMPATIK-CANONICAL`

## Environment separation

- `development`, `test`, and `production` profile projection implemented in `scripts/lib/environment-profiles.ts`.
- Child environments exclude inherited `PG*` and `PRISMA_DATABASE_URL` values.
- Diagnostics redact database URLs, passwords, hashes, tokens, and session secrets.
- Port 5432 rejected for all profiles.
- QA target requires loopback port 55432 and database name.

## Setup planning

- `reuse-qa`: validates and reuses existing QA; no provisioning/migration/seed actions.
- `new-qa`: requires explicit approval before migration or synthetic fixture writes.
- `manual`: copies guidance from `.env.example` without database mutation.
- Repeat planning is deterministic/idempotent.

## Execution-ready acceptance

```text
Environment profile/setup planning tests: 8/8 pass
Maintenance toolkit tests: 2/2 pass
Execution contract tests: 5/5 pass
Targeted toolkit regression: 47/47 pass
TypeScript: pass
Isolated QA maintenance execution: pass
QA database identity: simpatik_qa|127.0.0.1|55432|PostGIS 3.7.0
QA backup archive + SHA-256 metadata: pass
Restore archive verification (non-mutating): pass
Local lifecycle start/status/stop on port 3199: 0/0/0
```

PowerShell simulations:

```text
Diagnose: exit 10, read-only
Repair config: exit 10, dry-run
Update v1.0.2: exit 10, side-by-side dry-run
Rollback v1.0.1: exit 10, dry-run
```

No simulation accessed office paths or a database.

## Maintenance Center integration

`mulai-deploy.cmd` now routes to `deployment\maintenance-center.ps1` with menu actions for health, update, rollback, lifecycle, backup, restore rehearsal, diagnosis, inventory, and documentation.

Dry-run, prepare, and apply are distinct. Production update/rollback remains guarded and returns refusal until actual-server validation and approval. Local lifecycle verifies launcher ownership before stopping a PID. Path `E:\website\SIMPATIK` was not accessed. Future integration can invoke existing external scripts:

```powershell
.\deployment\diagnose.ps1 -QaOnly
.\deployment\repair-config.ps1 -ConfigPath <external-config>
.\deployment\update-aplikasi.ps1 -Version v1.0.2
.\deployment\rollback-aplikasi.ps1 -Version <previous>
```

Fresh installation may use wizard/configuration planning. Existing update should reuse validated external configuration. Mutations require explicit `-Apply -ConfirmApproval`. Database rollback remains refused.

## Remaining blockers

- No office/server integration validation performed.
- No production configuration read or changed.
- Dependency vulnerabilities remain: 12 reported (6 moderate, 6 high); no forced fix.
- Production basemap provider approval remains separate.
