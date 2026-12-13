# Dependency Security Review — SIMPATIK V1.0.1

Date: 2026-12-10  
Scope: committed `package-lock.json` and installed top-level dependency tree.  
Host: local Windows 11 development environment.  
Server-office validation: not performed.

## Evidence

Commands run:

- `npm audit --offline --json`
- `npm ls --depth=0`

Clean extracted install and online audit result:

- `npm ci --include=dev`: succeeded in extracted release.
- npm reported: 12 vulnerabilities (6 moderate, 6 high).
- Direct vulnerable packages: `prisma@6.19.0` high and `exceljs@4.4.0` high.
- Prisma chain: `@prisma/config@6.19.0` → `deepmerge-ts@7.1.5`, `effect@3.18.4`; audit fix requires Prisma `7.10.1` major.
- ExcelJS chain: `archiver@5.3.2`, `unzipper@0.10.14`, `uuid@8.3.2`, `glob@7.2.3`, `rimraf@2.7.1`; audit fix proposes ExcelJS `1.7.0` major/downgrade.
- High advisory includes `unzipper` Zip Slip (`GHSA-2756-j7rr-9464`, CVSS 8.1), but SIMPATIK uses ExcelJS stream writer for server export; upload parsing uses SheetJS/PapaParse, so direct reachability of this unzip path from user upload was not established.
- Prisma is used for application DB access, guarded migration, and generation; advisory reachability is primarily build/CLI dependency and requires product-compatible Prisma review.

The extracted audit JSON is retained in disposable QA artifacts, not release package. Previous offline audit showed zero because advisory cache was incomplete/stale; it is superseded by this clean-install result.

No `npm audit fix --force`, major dependency upgrade, downgrade, or lockfile rewrite was performed. Online advisory status is now confirmed for the extracted lockfile.

Installed top-level versions came from the current lockfile installation. No `npm audit fix --force`, major dependency upgrade, downgrade, or lockfile rewrite was performed.

## Assessment

The clean extracted install confirms 12 actionable advisories in the frozen dependency graph. The high findings are split between Prisma tooling/configuration and ExcelJS's transitive archive readers. Runtime reachability is limited by current use: ExcelJS writes authenticated exports; uploads use SheetJS/PapaParse, so direct `unzipper` upload reachability was not established. Prisma CLI/configuration runs during guarded build/migration and must not process untrusted input.

Production owner must choose one action before go-live: accept documented residual risk with compensating controls, or schedule separately tested Prisma/ExcelJS changes. Audit suggestions are not safe automatic fixes: Prisma `7.10.1` is a major upgrade and ExcelJS `1.7.0` is an incompatible downgrade recommendation. Do not use `npm audit fix --force`.

Residual risk includes archive-processing vulnerabilities in export dependencies, Prisma tooling/configuration advisories, transitive dependency drift if install source changes, and the external SheetJS tarball install source.

## Mitigations

- Ship and verify `package-lock.json`.
- Use `npm ci --include=dev` on an approved build host or dependency mirror.
- Do not ship `node_modules` copied from another OS/architecture.
- Keep deployment config, credentials, and runtime data outside release directory.
- Re-run audit after any dependency or lockfile change.
