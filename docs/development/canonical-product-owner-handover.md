# Canonical Product Owner Handover

## Preview

```text
http://127.0.0.1:3002
```

Source process cwd:

```text
D:\SIMPATIK-CANONICAL
```

QA database:

```text
127.0.0.1:55432/simpatik_e2e_20261212
```

Synthetic login:

```text
Email: qa-admin@simpatik.test
Password: qa-synthetic-password
```

## Commands

From canonical directory:

```bash
npm ci --include=dev
npm run db:generate
npm run typecheck
npm run dev
npm run akun
npm run stop -- 3002
npm run build
npm test
```

Do not copy old `.env`. Do not use PostgreSQL port 5432. Use disposable QA environment only.

## Synthetic fixture

```text
public/contoh/Simulasi_Multi_Sheet.xlsx
public/contoh/Data_Tinjauan_Campuran.csv
public/contoh/Master_Trafo_Jabar.csv
qa/fixtures/functional-review.csv
```

## Map

Development preview enables:

- OSM road tiles: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
- Esri World Imagery satellite tiles: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`
- Road/satellite switch button `Ubah peta dasar`.
- `OpenStreetMap contributors` attribution for road.
- `Powered by Esri` attribution for satellite.
- Blue Master, orange review, green confirmed markers.
- Concentric points at zero distance.
- Connecting line, distance label, tooltip, A/B focus, inspection card.
- 2D/3D and clean map controls.

No-basemap fallback remains available when provider variables are empty.

Provider activation is local development evaluation only. Production approval, licensing, CORS, egress, rate limits, and current attribution remain deployment gates.

## Evidence

```text
qa-artifacts/canonical-road.png
qa-artifacts/canonical-satellite.png
```

Preview browser verification observed satellite mode:

```text
data-map-mode=satellite
data-points=10
attribution=Powered by Esri · WGS84
```
