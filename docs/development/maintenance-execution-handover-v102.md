# Maintenance Execution Handover V1.0.2

Date: 2026-12-13
Canonical source: `D:\SIMPATIK-CANONICAL`

Approved application delta: Opsi A role selector for new accounts; default `USER`, explicit `ADMIN`; targeted ADMIN/CRUD regression passed.

## Operator entry point

```cmd
mulai-deploy.cmd
```

PowerShell direct:

```powershell
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action health
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action update -Mode dry-run -Version v1.0.2
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action rollback -Mode prepare -PreviousVersion v1.0.1
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action lifecycle -Mode apply -Lifecycle status -Port 3000 -ConfirmApproval
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action backup -Mode dry-run
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action restore -Mode dry-run
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action diagnose -Mode dry-run
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action inventory -Mode dry-run
```

Exit codes:

```text
0  success
10 warning / dry-run / ready with requirements
20 configuration error
30 not ready
40 refused / approval or capability boundary
50 failure
```

## Local execution evidence

```text
Targeted toolkit regression: 47/47 pass before final gate
TypeScript: pass
ADMIN role/CRUD regression: 51/51 pass before final gate
QA identity: simpatik_qa|127.0.0.1|55432|PostGIS 3.7.0
Actual restore: PASS to simpatik_qa_restore_final_20261213
Restore schema/data/relations: PASS
Actual release A/B switch, rollback, startup recovery: PASS on port 3218
Production build: pass for release A and B
Update dry-run: exit 10
Rollback dry-run: exit 10
Inventory dry-run: exit 10
Local lifecycle port 3199 start/status/stop: 0/0/0
Windows Task Scheduler/Caddy: simulated only
```

`qa/maintenance-execution.mjs` records sanitized output in ignored `qa-artifacts/maintenance-execution/`.

## Backup and restore

Backup implementation records target identity, archive filename, creation time, SHA-256, and metadata. Local execution used only QA PostgreSQL `127.0.0.1:55432` with synthetic credentials supplied outside repository.

Actual restore completed into disposable QA database `simpatik_qa_restore_final_20261213` on `127.0.0.1:55432`. Verification: PostGIS `3.7.0`, migration ledger `7`, source/restore counts identical (`pengguna 2`, `gudang_master 50`, `titik_master 2571`, `sesi_pencocokan 67`, `hasil_pencocokan 1213`, `batch_impor 118`), foreign-key orphan count `0`. Restore target is retained for QA inspection; cleanup is not automatic. Production restore is never part of automatic application rollback.

## Environment reuse

External config remains supported. Existing compatible configuration is reused; operator is not asked to re-enter credentials. Migration, reset, seed, and `db push` are not implicit setup actions.

## Benchmark aktual lokal

Measured on this host, one isolated run:

```text
Release A build: 29.601 s
Release B build: 28.089 s
A -> B total switch: 1.040 s
A -> B measured downtime window: 1.226 s
B -> A total rollback: 1.032 s
B -> A measured downtime window: 1.213 s
Startup failure recovery to A: 1.061 s
Actual restore database write: 1.168 s to simpatik_qa_restore_bench_20261213; schema/data verification completed on simpatik_qa_restore_final_20261213
```

Measured dry-run/setup timings below are not deployment benchmarks:

```text
QA identity: 154 ms
Dependency + Prisma generation: 39.196 s
Production build: 9.686 s
Candidate startup + health: 1.475 s
Contained startup failure: 15.029 s
Update + rollback dry-run: 843 ms
QA backup + archive verification: 1.572 s
Inventory twice/idempotency: 1.078 s
```

These are measurements, not target guarantees. Office update, downtime switch, production rollback, and production backup/restore were not measured.

## Actual versus simulated

Actual local:

- Node/npm/Prisma generation.
- Production build.
- QA database identity.
- QA backup archive and metadata.
- Archive verification.
- Local process lifecycle ownership on port 3199.
- Read-only inventory and diagnostic.

Simulated or guarded:

- Production release switch.
- Production rollback.
- Windows Service and Task Scheduler.
- Caddy, HTTPS/TLS, firewall, ACL, Windows Server host behavior.
- Production database backup/restore.

Pending actual-server validation:

- Root `E:\website\SIMPATIK`.
- Existing PostgreSQL/PostGIS database.
- Runtime account `SIMPATIKRunner`.
- Scheduled recovery task.
- Caddy and certificate lifecycle.

Toolkit fingerprint: `docs/development/toolkit-final-fingerprint.sha256`.

Sanitized toolkit snapshot/archive are generated outside canonical after final verification. Archive SHA-256 is reported in handover output and is not embedded here to avoid self-referential metadata.

No office path, operational database, PostgreSQL port `5432`, Git remote, commit, push, or deployment was accessed.
