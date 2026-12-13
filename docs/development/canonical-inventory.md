# Canonical Source Inventory

Date: 2026-12-12

## Canonical candidate

```text
D:\SIMPATIK-CANONICAL
```

Source basis:

```text
D:\SIMPATIK-QA\simpatik-qa-01\application-candidate-v102-fresh
```

Selective copy includes source, public synthetic fixtures, Prisma schema/migrations, scripts, QA harness, tests, deployment toolkit, docs, package manifest, lockfile, TypeScript/Next/PostCSS config, and sanitized environment template.

Excluded and verified absent:

```text
.env
.git
node_modules
.next
.venv
credentials
private keys
database files
logs
test-results
qa-artifacts
```

## Provider evaluation

### Road

```text
https://tile.openstreetmap.org/{z}/{x}/{y}.png
```

Official policy: https://operations.osmfoundation.org/policies/tiles/

Development preview constraints observed:

- Attribution required.
- Active viewport tiles only.
- No bulk prefetch, offline download, or tile redistribution.
- Availability best-effort; no SLA.
- Browser default requests generally satisfy policy headers; identifiable application traffic is expected.

Canonical development attribution:

```text
OpenStreetMap contributors
```

### Satellite

```text
https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}
```

Service metadata: https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer?f=pjson
Esri attribution guidance: https://developers.arcgis.com/documentation/glossary/esri-attribution/

Observed metadata:

- Tile service uses 256px cached tiles in Web Mercator.
- Tile endpoint order is `{z}/{y}/{x}`.
- Copyright metadata: `Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community`.
- `exportTilesAllowed` is false; no export/offline cache is used.
- Esri attribution is required; preview displays `Powered by Esri`.

## Activation boundary

Providers are enabled only in local development preview with synthetic QA coordinates. They are not approved for production deployment. Production must receive explicit provider/license/CORS/egress approval and current attribution review. Removing provider variables restores strict no-basemap fallback.

## Runtime safety

Canonical `npm run dev` passes through `scripts/dev-runtime.ts`, which rejects development `DATABASE_URL` port 5432 before Next starts. QA port 55432 remains allowed only for verified disposable targets.
