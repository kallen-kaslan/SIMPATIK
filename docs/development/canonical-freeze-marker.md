# Canonical Freeze Marker

Status: `APPLICATION CORE FROZEN — V1.0.2`

Toolkit status: `EXECUTION-READY LOCAL HANDOVER — 2026-12-13`.

Date: 2026-12-13
Canonical source: `D:\SIMPATIK-CANONICAL`
Clean preview tested: `http://127.0.0.1:3000`
Product-owner preview endpoint: `http://127.0.0.1:3002`

## Freeze rule

Application core V1.0.2 remains frozen except approved Opsi A role-management delta. Opsi A changed only `scripts/akun-cli.ts` and `src/app/(kerja)/akun/page.tsx`: explicit ADMIN/USER choice for new accounts, default USER, existing authorization guards unchanged. Toolkit changes are tracked separately by `docs/development/toolkit-final-fingerprint.sha256` and `docs/development/maintenance-execution-handover-v102.md`. No matching, map, export, schema, migration, operational database, Git, or office deployment change occurred.

## Verified gate

- Clean `npm run dev` from canonical starts normally on port `3000`.
- Clean preview `/api/status` returns HTTP 200.
- Unit 121/121 pass.
- TypeScript pass.
- ADMIN role/CRUD targeted regression 51/51 pass.
- Production build pass for release A and release B.
- PostGIS backend 30/30 pass.
- DB browser 4/4 pass.
- Outage/recovery 1/1 pass.
- Full isolated product E2E 52/52 pass in 5.6 minutes.
- Canonical account CLI add/delete smoke pass.
- Road/satellite map evidence captured.
- Frozen application fingerprint: `docs/development/canonical-final-fingerprint.sha256`.
- Toolkit fingerprint: `docs/development/toolkit-final-fingerprint.sha256`.
- Execution handover: `docs/development/maintenance-execution-handover-v102.md`.
- `.env.example` included; actual `.env` excluded.
- Sanitized snapshot: `D:\SIMPATIK-V1.0.2-snapshot-final`.
- Sanitized archive: `D:\SIMPATIK-V1.0.2-source-final-3.zip`.
- Clean clone npm ci/setup/generate/typecheck/build: pass.
- Human checklist: `docs/development/product-owner-approval-checklist.md` complete.

## Freeze exclusions

- No Git commit or push.
- No repository creation/publication.
- V1.0.2 sanitized archive created outside canonical; no frozen V1.0.1 archive overwritten.
- No office server/Caddy changes.
- No Task Scheduler changes.
- No existing database migration.
- No production basemap activation.
- No production go-live.

## Final operational gate

- Actual synthetic backup restored to separate `simpatik_qa_restore_final_20261213` at `127.0.0.1:55432`; schema, PostGIS, seven migrations, row counts, and referential checks passed.
- Actual local release A/B switch, rollback, and startup-failure recovery passed on port `3218`.
- Task Scheduler, Caddy, TLS, Windows Service, and office host remain simulated/pending only.
- Final evidence: ignored `qa-artifacts/final-operational-gate-20261213.json`.

## Remaining production gates

Dependency vulnerabilities require remediation or formal risk acceptance. Production provider/license/CORS/egress approval, backup/restore and rollback rehearsal, Caddy/Task Scheduler/TLS/Windows Server validation remain outside this local freeze.
