# SIMPATIK V1.0.1 Release Guide

Status: local acceptance candidate. Production deployment remains blocked by unresolved dependency vulnerabilities and pending office-server verification.

## Contents

The generated V1.0.1 archive is a local source deployment bundle. Its adjacent `.sha256` sidecar is the authoritative archive name and checksum for each packaging run. It contains application source, Prisma schema/migrations, package manifest/lockfile, deployment toolkit, public sample/vendor assets, sanitized docs, and generated `RELEASE-SHA256.txt`. It excludes Git history, `.env` files, credentials, private keys, operational workbooks, internal PRD, local QA artifacts, caches, logs, and `node_modules`.

## Update from V1

1. Keep V1 release and data/config/log/backup roots unchanged.
2. Extract V1.0.1 into a new sibling release directory. Never overwrite a running V1 directory.
3. Verify archive SHA-256 against the supplied checksum and stop on mismatch.
4. Run read-only server preflight and `qa\deployment-simulation.ps1` from the candidate. The bundle deliberately includes only this read-only QA simulation; it does not contain browser or database test suites.
5. Install dependencies with `npm ci --include=dev` on an approved Windows build host or internal mirror. Do not copy `node_modules` from another OS/architecture.
6. Put production config outside release root. Set approved HTTPS basemap URL and matching attribution values only if IT approves tile egress/license/privacy.
7. Run guarded build/start and readiness checks using external config and exact approved target. Do not use direct `prisma migrate`, `db push`, reset, or seed commands.
8. Apply existing V1 database migrations only through the guarded DBA/IT workflow if target schema is not current. V1.0.1 compatibility changes add no new migration.
9. Smoke test login, matching, map points/labels/inspection, exports, CSP, and no-basemap fallback before switch.
10. Switch approved service/proxy to candidate only after backup, readiness, and maintenance approval.

`NEXT_PUBLIC_*` map values are embedded during `next build`; changing them after build requires rebuilding candidate release.

## Rollback

- Keep V1 release directory intact until candidate acceptance.
- Switch application/service/proxy back to prior V1 version through approved side-by-side procedure.
- Preserve data, external config, logs, and backups.
- Do not perform automatic database rollback. Use DBA-approved forward fix or restore procedure if schema compatibility requires it.
- Re-run read-only status and record checkpoint after rollback.

## Environment changes

New optional public values:

- `NEXT_PUBLIC_MAP_TILE_URL`
- `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION`
- `NEXT_PUBLIC_MAP_SATELLITE_TILE_URL`
- `NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION`

URLs must be approved HTTPS raster templates containing `{z}`, `{x}`, and `{y}`. Never place credentials or private tokens in `NEXT_PUBLIC_*` values. Leaving values unset keeps local background-only map mode.

## Validation still required at office

- Windows Server 2016 + Node.js 24 runtime under non-administrator `SIMPATIKRunner`.
- Task Scheduler lifecycle, Caddy proxy, TLS, cookies, headers, and CSP through ingress.
- Approved internal/external tile provider reachability, license attribution, privacy, rate limits, and browser egress.
- Chrome/RDP software-rendering WebGL behavior and graceful fallback.
- Backup/restore, side-by-side switch, rollback, capacity, ACL, service recovery, and maintenance window.
- Online dependency advisory audit from approved registry/mirror.

No office-server test is claimed by this package.
