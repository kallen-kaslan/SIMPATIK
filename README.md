# SIMPATIK V1.0.2

Sistem Pencocokan & Pemetaan Titik Koordinat.

## Quickstart

Prerequisite: Node.js 24. For database mode, use approved disposable PostgreSQL/PostGIS QA at `127.0.0.1:55432`.

```bash
git clone <private-repository-url>
cd SIMPATIK
npm run setup:dev
npm run dev
```

When `.env` is absent, setup shows:

```text
1. Gunakan database QA existing
2. Siapkan database QA disposable baru
3. Mode demo tanpa database
4. Konfigurasi manual
0. Keluar
```

Recommended local laptop flow: choose `1` and provide approved QA credentials through masked prompts. Setup validates target identity, PostGIS, migration ledger/table readiness, generates local session/admin material, configures OSM/Esri development providers, installs dependencies, generates Prisma Client, and creates synthetic fixtures. It never resets, seeds, migrates, or pushes an existing database automatically.

Mode `3` creates demo `.env` without `DATABASE_URL`; application intentionally uses JSON fallback and configured basemap providers. No-basemap remains valid when provider values are empty.

Open `http://127.0.0.1:3000`.

## Environment

Use `.env.example` as template only. `npm run setup:dev` creates `.env` through wizard when missing. Never copy an operational `.env`. Development rejects PostgreSQL port `5432`; use only approved QA port `55432`.

PowerShell manual template:

```powershell
Copy-Item .env.example .env
```

Existing valid `.env` is reused idempotently; credentials are not requested again.

## Commands

```bash
npm run akun
npm run stop -- 3000
npm run build
npm test
npm run typecheck
```

`npm run akun` opens add/delete menu. Password input is masked.

## Development basemap

Local development can use configured OSM road and Esri satellite templates from `.env`. Provider values are browser-visible and must contain no secret. Production provider activation needs separate approval.

## Safety

Do not commit `.env`, credentials, private keys, database files, logs, operational data, `node_modules`, `.next`, `.venv`, QA artifacts, or test output.

See [clean clone acceptance](docs/development/clean-clone-v102.md), [repository handover](docs/development/repository-ready-v102.md), and [security policy](SECURITY.md).
