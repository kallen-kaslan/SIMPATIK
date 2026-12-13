# Engineer Reference V1.0.2

## Architecture

```text
Browser
  -> Next.js App Router / API routes
  -> repository abstraction
  -> Prisma Client
  -> PostgreSQL + PostGIS

Windows operator
  -> mulai-deploy.cmd
  -> PowerShell 5.1 maintenance-center.ps1
  -> guarded deployment scripts / Node runtime wrapper
  -> external config, releases, logs, backups
```

## Data model / ERD

Canonical schema: `prisma/schema.prisma`.

```text
Pengguna 1 --- n SesiPencocokan
Pengguna 1 --- n GudangMaster
GudangMaster 1 --- n TitikMaster
SesiPencocokan 1 --- n HasilPencocokan
SesiPencocokan 1 --- n BatchImpor
TitikMaster 1 --- n HasilPencocokan (selected/related candidate)
```

Schema and migration files are source of truth for field types, constraints, indexes, and relation actions. Toolkit work did not change them.

## Data dictionary

- `Pengguna`: account identity, role, active state, password hash, audit timestamps.
- `GudangMaster`: logical master-data collection and ownership.
- `TitikMaster`: code, coordinates, description, geometry/indexed spatial fields.
- `SesiPencocokan`: user-owned matching workspace and processing state.
- `HasilPencocokan`: input row, selected candidate, distance/status, manual note and confirmation state.
- `BatchImpor`: import batch identity and source metadata.
- `_prisma_migrations`: Prisma migration ledger; application role must not mutate it.

## Roles and permissions

- Application roles: `ADMIN`, `USER`.
- Only active ADMIN accounts manage accounts and master data.
- USER access remains owner-scoped.
- QA DB roles: synthetic `qa_admin` for approved migration/maintenance and `qa_app` for runtime least privilege.
- Production runtime/database identities remain external and are not embedded.

## Business logic

- Matching supports code and coordinate-based reconciliation.
- Candidate search uses accepted radius/tolerance rules.
- Confirmation, notes, reprocessing, export contract, map behavior, and two-way audit remain frozen application behavior.
- Approved Opsi A changes only new-account role selection in account UI/CLI; matching, map, export, API contracts, schema, and authorization guards remain unchanged.

## Component locations

- UI/pages: `src/app`, `src/components`.
- API: `src/app/api`.
- Business and repository logic: `src/lib`.
- Schema/migrations: `prisma`.
- Local/deployment scripts: `scripts`, `deployment`.
- QA harness: `qa`.
- Tests: `tests`, `tests/e2e`, `qa/tests`.

## Credential rotation

1. Prepare new secret outside repository.
2. Update external environment atomically with owner approval.
3. Restart only approved application runtime.
4. Verify `/api/status`, login, and DB connectivity.
5. Revoke old credential after verification.
6. Never log plaintext, URL credentials, session secret, or password hash.

## Certificate lifecycle

Caddy/TLS remains actual-server responsibility. Before expiry: issue/renew certificate, verify chain and private-key ACL, reload Caddy, check HTTPS and CSP, then retain rollback copy under approved external backup policy.

## Disaster recovery

1. Preserve external config, release archive, backup metadata/checksum, and logs.
2. Verify backup archive before any restore.
3. Restore only into separately approved disposable/DR database first.
4. Run schema identity, PostGIS, application health, and critical workflow checks.
5. Application rollback switches release only; it never restores production DB automatically.
6. Production restore requires DBA/owner procedure and explicit target approval.
