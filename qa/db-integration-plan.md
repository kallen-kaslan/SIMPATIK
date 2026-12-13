# QA Gate 1A.3 Database Integration Plan

Status: plan and guard only. No provisioning or DB connection executed.

## Approved target contract

- Host: `127.0.0.1`
- Port: `55432` only
- Database: `simpatik_qa`
- Data directory: new absolute directory on approved D/E drive
- Role: synthetic least-privilege application role
- `QA_SANDBOX=1` required
- Existing port `5432` forbidden
- Existing PostgreSQL service untouched

## Stages

1. Verify new data directory does not exist or is empty and owned by QA run.
2. Verify port 55432 free.
3. Verify PostgreSQL/PostGIS binaries already available.
4. Initialize temporary instance with loopback binding and explicit auth config.
5. Start only child `postgres`/`pg_ctl` process owned by QA launcher.
6. Create synthetic DB/roles only inside instance.
7. Verify `current_database`, server port, data directory and PostGIS extension identity.
8. Run approved Prisma migrations against `simpatik_qa` only.
9. Run synthetic integration suite.
10. Stop only QA child process; preserve stopped instance only if owner requests regression reuse.

## Required test groups

- Migration and PostGIS geometry/SRID/index checks.
- JSON/PostGIS parity for exact, near, radius and tolerance boundaries.
- Equal-distance tie behavior recorded as product-rule-required, not auto-fixed.
- Duplicate import idempotency.
- Transaction rollback and partial-write checks.
- Concurrent matching and confirmation invariants.
- Foreign key cascade/set-null and orphan checks.
- Connection loss/recovery and readiness behavior.
- API integration with synthetic account/session.
- Browser-to-backend-to-DB workflow, separate from mock-browser results.

## Stop conditions

- Any target identity mismatch.
- Port 5432 appears in QA connection/config.
- Data directory exists with unknown contents.
- PostGIS missing.
- Migration target cannot be proven `simpatik_qa`.
- Any real credential, operational data or existing service is required.
- Resource pressure exceeds approved conservative limits.
