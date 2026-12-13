# Local Recovery Verification Report

Date: 2026-12-12

## Scope

Candidate only:

```text
D:\SIMPATIK-QA\simpatik-qa-01\application-candidate-v102-fresh
```

Disposable QA only:

```text
127.0.0.1:55432/simpatik_qa
PostGIS 3.7.0
```

No office server, PostgreSQL port 5432, production data, frozen release archive, Git mutation, commit, push, or publication used.

## Verified

```text
Unit tests: 118/118 pass
TypeScript: pass
PostGIS backend regression: 30/30 pass
Synthetic browser suites: 7 pass, 3 skipped by intentional tile-mode gating
Real-DB browser suites excluding outage: 4/4 pass
Disposable DB outage/recovery: 1/1 pass
Preview /api/status after outage: HTTP 200
```

Preview status:

```json
{"aplikasi":"SIMPATIK","status":"siap","versi":"1.0.1","penyimpanan":"postgis"}
```

## Browser evidence

Direct local preview inspection used synthetic QA account only:

```text
http://127.0.0.1:3102
```

Screenshots:

- `qa-artifacts/2026-12-12-local-recovery-freeze/preview-empty.png`
- `qa-artifacts/2026-12-12-local-recovery-freeze/preview-selected.png`

Observed:

- MapLibre canvas rendered with `data-ready="true"`.
- Map had `data-tiles-ready="true"` and ten synthetic points.
- Table and map rendered together.
- Master/review rows visible.
- Inspection panel opened from selected row.
- Manual note input and save control visible.
- 2D/3D controls visible.
- No-basemap attribution showed `Tanpa peta dasar · WGS84`.
- No external resource names observed in direct preview inspection.

Real provider visual parity remains unverified because provider variables are intentionally empty.

## Product E2E result

First full candidate preview run:

```text
52 total
42 passed
10 failed
```

Independent failure classification found no confirmed product defect:

- API BBOX assertion expected old B coordinate after confirmed correction; current effective-coordinate contract correctly returned one point.
- Master-card tilt assertion sampled spring before settling and does not account for reduced-motion behavior.
- Import-validation tests read `.env` directly although candidate intentionally has no `.env`.
- Map-style/HUD tests require two providers while preview intentionally runs no-basemap.
- OSM-to-Esri fallback test contradicts strict approved-provider policy.
- Filter test omitted required master-selection step.
- Workspace test selected first persistent master, causing shared-state contamination.
- Visual test used removed `.legend-count` selector instead of current `Info Peta · N titik` control.

Candidate test-only corrections aligned stale assertions, required setup, deterministic master selection, no-basemap policy, current HUD selectors, and reduced-motion/headless behavior.

## Isolated product E2E rerun

Product E2E used a dedicated disposable identity:

```text
Database: 127.0.0.1:55432/simpatik_e2e_20261212
Temporary app: http://127.0.0.1:3103
Synthetic admin: qa-admin@simpatik.test
```

The temporary app and database were separate from the preview database `simpatik_qa`. Product tests therefore could create, update, and delete synthetic fixtures without contaminating preview state.

Final result:

```text
TypeScript: pass
Product E2E: 52/52 pass
Duration: 6.1 minutes
Temporary app port 3103: stopped after verification
Original preview port 3102: HTTP 200 after verification
```

Strict no-basemap behavior is now covered in the product suite. Synthetic road/satellite switching remains covered by the separate QA basemap suite.

## Freeze decision

```text
LOCALLY FREEZE-READY
```

This means source candidate and disposable local QA evidence are stable. It does not approve production deployment, office database migration, Caddy/Task Scheduler changes, real-provider basemap use, Git publication, or replacement of the frozen V1.0.1 archive.

## Remaining deployment gates

1. Product-owner acceptance of local preview.
2. Approved real basemap provider URL, attribution, CORS, and egress validation if basemap is required.
3. Production backup/restore and rollback rehearsal.
4. Office Caddy, Task Scheduler, TLS, and Windows Server validation.
5. Explicit approval before promotion to canonical source, repository publication, or release packaging.

No production deployment claim is made.
