# SIMPATIK Deployment Requirements

Status dokumen: rancangan Phase 2A. Nilai server aktual belum diverifikasi.

## Status labels

- **VERIFIED:** terlihat dari repository saat audit lokal.
- **UNVERIFIED:** harus diperiksa di server RDP.
- **REQUIRED:** dibutuhkan untuk target deployment.
- **CONDITIONAL:** hanya dibutuhkan jika arsitektur yang dipilih memerlukannya.
- **OPTIONAL:** alat bantu administrasi, bukan runtime minimum.

## System prerequisites — Windows-first

| Komponen | Kebutuhan | Status | Catatan assessment |
|---|---|---|---|
| Windows | Windows Server/client edition 64-bit yang didukung Node.js 24 dan Prisma engine | VERIFIED target OS / UNVERIFIED version | Jangan mengasumsikan Windows Server edition atau build tertentu. |
| CPU/RAM/storage | Memenuhi beban import, build, PostgreSQL, log, dan backup | UNVERIFIED / REQUIRED | Ukur resource tanpa menghentikan service existing. |
| Hak administrator | Diperlukan untuk service, firewall, TLS, dan sebagian installer | UNVERIFIED / CONDITIONAL | Runtime memakai Windows service account minimum. |
| PowerShell | Windows PowerShell 5.1 untuk preflight baseline; PowerShell 7 optional | DESIGN BASELINE / UNVERIFIED | Toolkit harus menghindari syntax/cmdlet PowerShell 7-only pada mode 5.1. |
| Node.js | Node.js 24 sesuai README | VERIFIED target / UNVERIFIED server | Cek binary dan arsitektur aktual, bukan PATH user RDP saja. |
| npm | Package manager yang cocok dengan `package-lock.json` | VERIFIED project / UNVERIFIED server | Gunakan `npm ci` pada instalasi terkontrol. |
| Git/SSH | Hanya untuk online source distribution | UNVERIFIED / CONDITIONAL | Release artifact menghindari Git pada runtime. |
| PostgreSQL | Database production native Windows atau host internal terpisah | VERIFIED requirement / UNVERIFIED server | Jangan mengganti PostgreSQL existing. |
| PostGIS | Extension geometry/query | VERIFIED requirement / UNVERIFIED server | Aktivasi dan hak extension dikonfirmasi DBA. |
| Prisma native engine | Binary cocok dengan Windows/CPU/Node runtime | VERIFIED requirement / UNVERIFIED server | Validasi engine sebelum production switch. |
| Microsoft Visual C++ Runtime | Hanya jika diperlukan oleh dependency/native engine | UNVERIFIED / CONDITIONAL | Deteksi dulu; jangan install/upgrade otomatis. |
| Database CLI | `psql`/alat DBA | UNVERIFIED / OPTIONAL | Runtime aplikasi tidak harus memiliki CLI. |
| Windows Service | Lifecycle setelah logout/RDP disconnect/reboot | REQUIRED target / UNVERIFIED implementation | Native service atau wrapper seperti WinSW; kandidat, bukan keputusan. |
| Reverse proxy | HTTPS/trusted proxy | UNVERIFIED / CONDITIONAL | Cek IIS existing dahulu; alternatif harus disetujui IT. |
| TLS certificate | Sertifikat dipercaya workstation kantor | UNVERIFIED / REQUIRED for production | Jangan hardcode hostname/IP. |
| Windows Firewall | Ingress scope dan database exposure | UNVERIFIED / REQUIRED for production | Rule baru memerlukan approval; jangan ubah existing rule otomatis. |

## Application dependencies

| Area | Bukti repository | Runtime/build |
|---|---|---|
| Next.js/React/TypeScript | `package.json`, lockfile | Build dan runtime |
| Prisma Client/CLI | `@prisma/client`, `prisma`, migrations | Generate/build; migration terkontrol |
| PostgreSQL/PostGIS | schema/migrations | Runtime required |
| ExcelJS/SheetJS/PapaParse | `package.json`, `public/vendor`, worker | Server export, browser import |
| MapLibre/deck.gl | `package.json` dan komponen peta | Browser runtime |
| Vendor worker assets | `scripts/salin-parser.mjs` | Required for browser parsing |
| Font assets | `@fontsource/*` | Bundled browser assets |

## Build-time versus runtime

### Build-time

- Node.js and npm.
- Complete dependency graph and lockfile.
- Prisma generate and engine.
- TypeScript/Next.js build toolchain.
- `postinstall` asset copy, unless approved vendor assets are supplied in a release artifact.

### Runtime

- Node.js compatible with built Next.js output.
- PostgreSQL with PostGIS and migrated schema.
- Private environment file containing production configuration.
- Approved basemap policy; external tile access is separate from server runtime.
- Background service and optional reverse proxy.

### Optional administration

- Git and SSH client for approved online updates.
- PostgreSQL CLI for DBA tasks.
- Browser on development PC for LAN smoke test.
- Windows PowerShell 5.1 for baseline preflight; PowerShell 7 only if selected and available.
- Windows Service/IIS administration tools only when approved by IT.

## External network dependencies

- GitHub private repository: online distribution only; use read-only deploy credential.
- npm registry and SheetJS CDN tarball: install-time only unless mirrored or bundled.
- OSM/ESRI or configured tile host: browser runtime; requires company approval and may fail offline.
- No server-side user-controlled URL fetch was identified in static audit.

## Shared-server safety

Preflight must report, without changing anything:

1. Existing applications and services relevant to chosen ports.
2. Existing Node.js, PostgreSQL, proxy, and service-manager versions.
3. Existing IIS sites/app pools and Windows Services when visible to the authorized account.
4. Listening ports and conflicts for proposed configurable ingress/backend ports.
5. CPU, memory, and free storage.
6. Current PostgreSQL instances and databases without printing credentials.
7. Windows Firewall rules relevant to proposed ingress/database paths.
8. Existing backup, antivirus, policy, and restart constraints when accessible to authorized administrator.

Preflight must not stop services, change PATH, install packages, open firewall ports, replace PostgreSQL, overwrite directories, or alter NTFS ACLs.

## Windows filesystem and native runtime safety

- Environment file, service wrapper configuration, data, logs, and backups use separate NTFS roots.
- Production environment and private keys receive ACLs limited to the service account and approved administrators.
- Application version directories are read-only to runtime where practical; runtime write access is limited to explicit data/log roots.
- Paths must be absolute/configurable, use Windows path APIs, and avoid assumptions about drive letters.
- Deployment must account for NTFS file locks: stop/switch service only through approved lifecycle steps; never overwrite a running version blindly.
- Prisma native engine and any Microsoft Visual C++ Runtime requirement must be detected and tested before switch.
- Service account must not be local administrator unless separately approved.
- PostgreSQL data directory and service ownership remain under DBA/IT control.

## Directory separation

Use separate configurable roots after approval:

- Application version directories: immutable per release.
- Private configuration: outside source tree, restricted permissions.
- Operational data: database and approved upload/export storage.
- Logs: service-managed, rotated, no secrets.
- Backups: separate protected storage, not application directory.

Exact paths are deployment decisions, not repository constants.

## RDP and recovery requirements

- Deployment steps have checkpoints and a recorded state/version.
- A disconnected RDP session must not terminate the application service.
- Reconnecting must allow safe resume or explicit rollback to previous application version.
- Startup must wait for database readiness; it must not run migrations automatically on every restart.
- Crash recovery must be delegated to approved service manager policy with bounded restart behavior.
- Database-not-ready state must produce failed readiness, useful sanitized logs, and no traffic acceptance.
- Reboot test must confirm service start without VS Code, terminal, or development PC.

## Unknowns before installation

Windows edition/build, architecture, hardware, PowerShell versions, permissions, Windows Service/IIS/other proxy availability, database location/version, PostgreSQL service ownership, existing ports/services, Firewall policy, Visual C++ Runtime, Prisma engine compatibility, internet/mirror availability, backup owner, RPO/RTO, expected concurrency, tile policy, and workspace access model remain UNVERIFIED.
