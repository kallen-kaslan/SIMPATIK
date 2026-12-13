# Full Workflow Verification — Port 3000

Date: 2026-12-12
Source: `D:\SIMPATIK-CANONICAL`

## Startup

Started canonical source from clean app-port state with:

```text
npm run dev
```

Environment used process-only:

```text
QA PostgreSQL/PostGIS: 127.0.0.1:55432/simpatik_e2e_20261212
App port: 3000
Basemap: OSM road + Esri World Imagery satellite
```

Health:

```text
HTTP 200
{"aplikasi":"SIMPATIK","status":"siap","versi":"1.0.1","penyimpanan":"postgis"}
```

## Manual browser workflow

Synthetic QA account used. No operational data.

- Login.
- Reset to clean workspace view.
- Open `Sesi baru`.
- Upload `public/contoh/Data_Tinjauan_Campuran.csv`.
- Select `Master Trafo Jawa Barat`.
- Start matching.
- Observed 124 result rows and 240 map points.
- Opened inspection panel.
- Saved manual note: `Catatan workflow QA sintetis`.
- Confirmed `Terima deskripsi master`.
- Opened export menu.
- Downloaded Excel 3-sheet export.
- Opened session history.
- Verified `Data Tinjauan Campuran` history session.
- Logout.

Screenshot:

```text
qa-artifacts/full-workflow-3000-final.png
```

## Shutdown

```text
npm run stop -- 3000
```

Result:

```text
Dihentikan: PID 21872 (port 3000) beserta anak prosesnya.
```

Final app-port check:

```text
APP_PORTS_CLEAN=true
```

PostgreSQL QA port `55432` remained running as infrastructure. No office server or PostgreSQL port `5432` was accessed.
