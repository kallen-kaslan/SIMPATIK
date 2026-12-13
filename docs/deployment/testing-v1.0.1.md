# V1.0.1 Test Report

Date: 2026-12-10. Environment: local Windows 11 development host and synthetic loopback QA only.

## Passed

- `npm test`: 104/104.
- `npx tsc --noEmit`: pass.
- `npm run build`: pass on current tree; Next reported `.env` loaded, so this is not clean external-config evidence.
- Release packaging verification: strict 123-entry allowlist and exclusion scan passed. Final archive hash is recorded in its adjacent `.sha256` sidecar; see handoff output for the exact candidate filename.
- `powershell.exe -NoProfile -File qa\deployment-simulation.ps1`: pass with limitations; all seven modules exit 10; no DB/service/OS/firewall/IIS/network mutation.
- `npx playwright test -c qa/playwright.config.mjs qa/tests/qa-browser.spec.mjs`: 5/5 synthetic browser tests pass, no DB and no external tile provider.
- Basemap/CSP focused tests: 9/9 pass.
- Release packager tests: 3/3 pass; strict allowlist excludes unknown files, runtime data, nested credentials, `.git`, `.venv`, `.next`, `node_modules`, and local environment files.
- Clean extracted `npm ci --include=dev`: succeeded; npm reports 12 vulnerabilities (6 high, 6 moderate). Details and residual risk in `security-dependencies-2026-12-10.md`; no forced fix.
- Disposable PostGIS Node integration/parity/reliability: 12/12 pass.
- Disposable PostGIS browser/API/readiness/outage: 5/5 pass.
- Synthetic basemap/WebGL browser suite: 9/10 pass, one expected mode skip; road/satellite switch, CSP, attribution, outage, marker/inspection, WebGL-disabled, and context-loss assertions pass.

## Not passed or not run

- Full `npx playwright test -c qa/playwright.config.mjs`: not a valid no-DB gate in current repo; DB suites fail before DB access because direct ESM import resolves `next/server` without extension under this runner. Isolated browser suite above is the valid synthetic result.
- Clean guarded production build from an extracted archive with external config: not completed. A temporary build with a `node_modules` junction was rejected by Turbopack workspace-root isolation. Existing local build loaded `.env`.
- Online `npm audit`: blocked by session policy; run from approved registry/mirror before production.
- Basemap provider reachability, CORS, attribution/license terms, and CSP through Caddy: not run; no provider enabled.
- Windows Server 2016, Windows Task Scheduler account, RDP software WebGL, Caddy/TLS, backup/restore, service lifecycle, update, rollback, and office server: not run.

## Final local package

Final local package: `SIMPATIK-V1.0.1-accepted-local-2.zip`; SHA-256 `7185EF603F7057674AD5BF93CA8488AD8B163C67BB5676726119A6C058DE7D43`; 124 entries, 123 inventory hashes, all matched. The packaging command emits a uniquely named archive, adjacent SHA-256 sidecar, and `RELEASE-SHA256.txt`. Archive contains no credentials, private keys, Git history, local QA artifacts, or operational data.

## Interpretation

This report proves local code and synthetic browser behavior only. It does not prove production deployment readiness. Release remains a candidate pending office/IT/DBA validation and clean external-config build.
