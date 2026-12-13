# SIMPATIK V1.0.1 Release Freeze Handover

Date: 2026-12-10  
Status: Local Release Candidate — PASS WITH LIMITATIONS  
Production approval: **not granted**

## Freeze

Freeze source, dependency versions, Prisma migrations, and official archive. Do not create another archive or change code without a new technical decision.

Official office-validation bundle:

- `SIMPATIK-V1.0.1-accepted-local-final-2.zip`
- SHA-256: `0F7F3157CD44CF2E3B7DB0987FAAFB0B9EF754952820E27DFEE538DB9AF6FA06`

Do not deploy older `release-2`, `release-final*`, or `release-candidate-*` trial archives.

## Basemap provider record

Historical V1 code used:

- Road: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
- Satellite: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`

These URLs are historical evidence only. V1.0.1 does not enable either provider by default.

### Provider decision gate

IT/application owner must choose one approved provider before setting public environment values. Do not infer approval from historical use. Options:

1. Approved internal GeoServer or tile host.
2. Approved external provider with written license, privacy, egress, CORS, rate-limit, and operational approval.
3. No-basemap mode.

### Configuration contract

Set values before `next build`, because `NEXT_PUBLIC_*` values are embedded into browser JavaScript:

```text
NEXT_PUBLIC_MAP_TILE_URL=https://approved.example.invalid/road/{z}/{x}/{y}.png
NEXT_PUBLIC_MAP_TILE_ATTRIBUTION=Provider credit and license link
NEXT_PUBLIC_MAP_SATELLITE_TILE_URL=https://approved.example.invalid/satellite/{z}/{x}/{y}.jpg
NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION=Provider credit and license link
```

Rules:

- HTTPS only.
- URL must contain literal `{z}`, `{x}`, `{y}` template placeholders.
- No credential, token, wildcard host, fragment, query string, or encoded placeholders.
- Each provider needs its own attribution. Satellite never inherits road URL or credit.
- CSP adds only origins derived from validated URLs to `img-src` and `connect-src`.
- Browser needs network access to tile origin; server-side database connectivity does not provide tile access.
- Provider must permit browser CORS and the actual request/referrer policy.
- Honor provider cache, rate, viewport-only, offline, and attribution terms.
- If provider requires linked or dynamic credits, owner must provide approved credit text/URL behavior before enabling it. Current app accepts configured attribution text; it does not discover provider credits dynamically.
- If any approval or network condition is absent, leave all values empty.

Detailed policy: [basemap-policy-v1.0.1.md](basemap-policy-v1.0.1.md).

## Dependency security actions

Clean extracted install reports 12 findings: 6 high, 6 moderate.

| Chain | Risk class | Reachability in SIMPATIK | Action |
|---|---|---|---|
| `prisma@6.19.0` → `@prisma/config` → `deepmerge-ts`, `effect` | High; recursive merge/Effect advisories | Prisma CLI/config and generation; runtime client path separate from CLI finding | Keep current version during freeze. Schedule Prisma 7 migration in separate tested change. |
| `exceljs@4.4.0` → `unzipper` | High Zip Slip advisory | App uses ExcelJS stream writer for authenticated export. Upload parsing uses SheetJS/PapaParse; direct unzipper upload reachability not established. | Keep export authorization/input limits. Review ExcelJS upgrade or replacement separately; do not downgrade to audit suggestion. |
| ExcelJS → `archiver`, `glob`, `rimraf`, `uuid`, `zip-stream` | Moderate transitive findings | Export/tooling dependency chain | Re-test export compatibility before any version change. No forced fix during freeze. |

Immediate mitigations:

- Keep `package-lock.json` and use `npm ci --include=dev`.
- Do not expose Prisma CLI or deployment scripts to untrusted input.
- Keep export endpoint authenticated and owner-scoped.
- Keep import size/type validation active.
- Keep config, database credentials, private keys, and runtime data outside release.
- Re-run approved online audit after a separately reviewed dependency change.

Residual risk: production remains blocked until security owner accepts the 12 findings or a separately tested compatible remediation is released.

Full report: [security-dependencies-2026-12-10.md](security-dependencies-2026-12-10.md).

## QA disposable cleanup

Two QA data directories were used:

- `D:\SIMPATIK-QA\simpatik-qa-01\data` — port `55432`, executable `C:\Program Files\PostgreSQL\18\bin\postgres.exe` via `pg_ctl.exe`.
- `D:\SIMPATIK-QA\v101-cluster-58eaf9484c5643d781ec32ddf793d48f\data` — port `55433`, same executable.

Ownership was established from `ownership.json` / run directory for QA work. Cleanup command is intentionally manual and exact:

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D 'D:\SIMPATIK-QA\simpatik-qa-01\data' -m fast stop
& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D 'D:\SIMPATIK-QA\v101-cluster-58eaf9484c5643d781ec32ddf793d48f\data' -m fast stop
```

Verify before each command:

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D '<exact-data-directory>' status
Get-NetTCPConnection -LocalPort 55432,55433 -State Listen
```

Do not run against port `5432`, Windows PostgreSQL service, or any directory without matching QA ownership evidence. If status/data ownership is ambiguous, stop and do not clean automatically. No automatic cleanup was performed in this session.

## Office update procedure

1. Preserve current V1 release, external config, data, logs, and backups.
2. Verify official archive SHA-256 before extraction.
3. Extract to a new sibling directory under the approved release root; never overwrite V1.
4. Run read-only `periksa-server.ps1`, status check, and deployment simulation.
5. Run `npm ci --include=dev` on approved host/mirror; do not copy `node_modules` across OS/architecture.
6. Place environment file outside release root with restricted ACL. Runtime values include existing approved `DATABASE_URL`, session secret, admin hash/email, and approved map values if any.
7. Run guarded build against exact approved existing database target. Do not run direct `prisma migrate`, `db push`, reset, or seed.
8. Compare migration history with V1. Apply only pending existing migrations through DBA/IT-approved guarded workflow and verified backup.
9. Start candidate on loopback `127.0.0.1:3100` through approved `SIMPATIKRunner` Task Scheduler configuration.
10. Validate `/api/status`, login, matching, export, map/no-basemap, CSP, cookies, and Caddy ingress before switching traffic.
11. Switch Caddy upstream to candidate during approved maintenance window.
12. Keep V1 available until acceptance sign-off.

## Rollback

- Restore Caddy upstream/service process to prior V1 release directory.
- Preserve external config, database, logs, and backups.
- Do not perform automatic database rollback.
- Use DBA-approved forward migration or restore procedure if schema state requires it.
- Re-run readiness and smoke checks after switch-back.

## Pending office verification

- Server OS/build, Node 24, npm, Prisma native engine and Visual C++ prerequisites.
- Non-administrator `SIMPATIKRunner` read/write ACL behavior.
- Task Scheduler start/recovery after logout/reboot.
- Existing Caddy service, TLS, trusted proxy, headers, CSP and Secure cookie behavior.
- Approved basemap provider, attribution/license, CORS, privacy, rate limit, and network egress.
- RDP/software WebGL and shader behavior.
- Backup/restore, maintenance window, capacity, monitoring, and rollback rehearsal.

Office deployment and production go-live remain unverified.
