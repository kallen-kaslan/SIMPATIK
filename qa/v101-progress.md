# V1.0.1 acceptance continuation — 2026-12-10

No final release authorized until all local gates pass. No office/5432 access. No commit/push.

## Verified this continuation
- Canonical prior source zip extracted into qa-artifacts/v101-extracted-1e956d280f814cfba51503351eec26af; no .env or node_modules initially.
- Actual npm ci --include=dev succeeded (377 packages); independently installed dependencies, no junction. Reproduced 12 vulnerabilities (6 high, 6 moderate).
- Online audit JSON exists in extraction/npm-audit-online.json. Exit 1 means findings, not failed audit. Details: Prisma config/deepmerge-ts/effect high; ExcelJS/archiver/glob/unzipper/uuid chain. No forced fix.
- External synthetic config qa-artifacts/v101-qa-runtime.env, guarded build exit 0 BUILD_COMPLETE. No database operations in build. First config had wrong synthetic hash length and correctly failed closed.
- QA runner boundary fix merged from agent: Playwright no longer collects node:test suites. Discovery 5 DB browser suites, Node DB tests must use tsx.
- Synthetic browser route-intercepted tiles: dual switch, road-only, none, outage individually passed. Initial route exact-template mismatch caused real failed fetch and raster render crash; fixed fixture glob. Weak tests strengthened to catch page errors. Must add actual response pixels, CSP, selection, timeout/context coverage.
- WebGL-disabled browser: fallback notice + table region/grid passed.

## Remaining
- Strong basemap visual/network+CSP+selection assertions; timeout; shader/context loss recovery; readable labels; attribution link policy.
- Standalone extracted startup on 3100 (PORT must be in external config, inherited PORT is stripped). Previous short-lived startup task stopped before smoke, no claim.
- Disposable new DB cluster and baseline V1 migration/data update/rollback proof.
- Limited runtime token/read-only ACL proof and restricted synthetic migration/key access.
- Online security report and compatible patch investigation.
- Correct runner fixtures to fail closed and not inherit external tile config.
- Final archive only after local gates, mark prior attempts obsolete (do not delete).

## Permission constraints
--enable-unsafe-swiftshader denied. Removed flag; safe --use-angle=swiftshader tests passed. Do not bypass.

## Known caveats
- Previous ledger falsely marked acceptance complete; superseded by this open-gate ledger.
- Earlier OSM claim that browsers cannot comply due User-Agent is wrong: browser Referer identification is allowed by policy; validate exact official wording before final report.
- No new artifact publishing: project/deployment docs sensitive, keep local files.
Final acceptance evidence: clean extracted npm ci reproduced 12 vulnerabilities; online audit chains documented. Guarded extracted build BUILD_COMPLETE. Disposable PostGIS Node 12/12, browser DB 5/5. Synthetic browser 9/10 with 1 expected mode skip; WebGL disabled/context loss pass; CSP/tile switch/outage/selection assertions pass. Read-only ACL runtime: source/node_modules/.next writes blocked, HTTP status 200 on extracted runtime. Final package generated after acceptance fixes; canonical `SIMPATIK-V1.0.1-accepted-local-2.zip` pending final hash notification.
Final immutable package verified: SIMPATIK-V1.0.1-accepted-local-final.zip, 124 entries, 123 inventory hashes, SHA256 09F7A82EBA3B593FFD2EA0F7EBEAD79014D89A6F3456CE9DDA78CC5544757D05, exclusions clean. Source final npm test 107/107 and typecheck pass.
Final source after label fix: npm 108/108, typecheck; synthetic browser 9 pass/1 expected mode skip; DB Node 12/12; DB browser 5/5. New final package pending immutable archive notification, then fresh extract/install/guarded build.
Latest archive verified: SIMPATIK-V1.0.1-accepted-local-final-2.zip, 124 entries, inventory 123/123, SHA256 0F7F3157CD44CF2E3B7DB0987FAAFB0B9EF754952820E27DFEE538DB9AF6FA06, exclusions clean. Fresh extraction npm ci + guarded build pending.
2026-12-11 regression: dev 500 root cause confirmed: development DB missing kandidat_master from migration 202612100002; raw SQL inserts that column at repositori.ts:396. Added schema-aware readiness metadata check and sanitized P2010/42703 HTTP 503 mapping. Added guarded setup:dev; first npm ci blocked by active dev server EPERM on lightningcss, no process stopped. Added clean-clone setup/repository docs and ignored qa-artifacts.
