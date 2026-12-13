# Product Owner Preview Handover

## Preview

Candidate PostGIS preview:

```text
http://127.0.0.1:3102
```

QA database:

```text
127.0.0.1:55432/simpatik_qa
```

Storage: PostgreSQL/PostGIS QA disposable. No production data.

## QA login

```text
Email: qa-admin@simpatik.test
Password: qa-synthetic-password
```

Use only local QA preview.

## First account from terminal

Run from project directory:

```bash
npm run akun
```

Menu:

```text
1. Tambah akun
2. Hapus akun
```

Add account flow asks for:

```text
Pilih [1/2]: 1
Email: user@example.test
Nama (opsional): Nama User
Kata sandi: ********
Password: ********
```

Password input is masked with `*`; plaintext password is not echoed. Minimum password length is 5 characters. Password is hashed with project scrypt helper before database storage.

Direct legacy commands remain available:

```bash
npm run akun -- daftar
npm run akun -- tambah user@example.test
npm run akun -- hapus user@example.test
```

For safe first-time setup, prefer menu mode. Account deletion keeps existing last-admin/last-account lockout guard.

Stop one local preview explicitly:

```bash
npm run stop -- 3101
npm run stop -- 3102
```

Without a port argument, `npm run stop` keeps legacy port `3000` behavior. The stop command never targets PostgreSQL port `55432`.

## Functional walkthrough

1. Login with QA admin account.
2. Open `Gudang Master`.
3. Upload synthetic XLSX:
   `public/contoh/Simulasi_Multi_Sheet.xlsx`.
4. Choose sheet `TRAFO` or `DIL`; verify rows and columns.
5. Select Master and choose `Cocokkan data`.
6. Upload synthetic CSV fixture:
   `qa/fixtures/functional-review.csv`.
7. Run matching.
8. Select result row and inspect map/panel.
9. Confirm candidate or coordinate decision.
10. Open `Ekspor hasil`.
11. Verify Excel 3 sheets, CSV, KML, and GeoJSON options.
12. Open `Riwayat sesi` to inspect persistence and reprocess flow.

## Map preview

Default QA preview uses no-basemap mode unless approved synthetic provider values are injected at build/start time. Synthetic road/satellite QA uses `road.tiles.qa.invalid` and `sat.tiles.qa.invalid`; no operational coordinates leave local environment.

Expected map evidence:

- map canvas rendered;
- WGS84 HUD and attribution visible;
- Master blue and review orange markers visible;
- selected inspection shows connecting line and distance label;
- 2D/3D controls work;
- WebGL loss/disabled fallback leaves table usable.

## Evidence

- Unit tests: 115/115 pass.
- TypeScript: pass.
- PostGIS backend regression: 30/30 pass.
- Browser DB regression: 5/5 pass.
- Product workflow E2E: 11/11 pass.
- Map/WebGL: 4/4 pass, one provider-mode test skipped by `QA_TILE_MODE=both`.
- Screenshots captured and inspected:
  - empty/tutorial state: map canvas present, overlay expected;
  - populated state: 3 points, canvas, table, no-basemap attribution;
  - selected state: inspection panel, markers, line, labels, distance `5,5 m`.

## Boundaries

Local QA evidence only. Office server, production database, port 5432, Caddy, Task Scheduler, production basemap, and go-live remain unverified.
