# SIMPATIK — BACA DULU

## Batas aman

Toolkit lokal tidak mengakses `E:\website\SIMPATIK`, server kantor, port PostgreSQL `5432`, database operasional, atau credential aktual.

Target QA lokal yang diizinkan: `127.0.0.1:55432` dengan database disposable. Semua nilai provider, password, dan secret berada di luar source repository.

## Launcher

```cmd
mulai-deploy.cmd
```

Menu:

1. Periksa kesehatan sistem
2. Update aplikasi
3. Rollback aplikasi
4. Start, Stop, Restart
5. Backup database
6. Uji restore backup
7. Log dan diagnosis
8. Inventaris sistem
9. Dokumentasi
0. Keluar

Command langsung:

```powershell
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action health
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action update -Mode dry-run -Version v1.0.2
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action rollback -Mode dry-run -Version previous
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action diagnose -Mode dry-run
powershell.exe -NoProfile -File deployment\maintenance-center.ps1 -Action inventory -Mode dry-run
```

Mode:

- `dry-run`: rencana/read-only; default.
- `prepare`: validasi dan rencana tanpa switch release atau perubahan database.
- `apply`: hanya untuk capability yang memang aktif, wajib `-ConfirmApproval`.

Update, rollback production, service kantor, Task Scheduler, Caddy, TLS, dan firewall tetap pending actual-server validation.

## Backup dan restore rehearsal

Backup aplikasi toolkit hanya menerima target QA loopback port `55432`. Backup produksi tidak dijalankan otomatis.

```powershell
powershell.exe -NoProfile -File deployment\backup-database.ps1
powershell.exe -NoProfile -File deployment\uji-restore-backup.ps1 -BackupPath <qa-backup> -TargetDatabaseUrl <qa-url>
```

Restore rehearsal tidak menghapus atau menggabungkan database restore otomatis. Retention dan cleanup memerlukan persetujuan operator.

## Diagnosis

```powershell
powershell.exe -NoProfile -File deployment\diagnose.ps1 -QaOnly
powershell.exe -NoProfile -File deployment\periksa-status.ps1 -Url http://127.0.0.1:3000/api/status
```

Exit code:

- `0`: sukses
- `10`: warning/ready atau dry-run
- `20`: konfigurasi invalid
- `30`: belum siap
- `40`: operasi ditolak
- `50`: gagal

## Troubleshooting

- `SETUP_BLOCKED_DEV_SERVER`: jalankan `npm run stop -- 3000`, lalu ulangi setup.
- Database tidak siap: pastikan QA PostgreSQL `55432` aktif; jangan mengganti ke `5432`.
- Build gagal: jalankan `npm ci --include=dev`, `npm run db:generate`, lalu `npm run typecheck`.
- Update/rollback ditolak: toolkit masih berada pada dry-run atau belum ada approval server aktual.
- Hubungi IT jika butuh akses server, service, Caddy, TLS, scheduler, backup produksi, atau database operasional.

## Dokumentasi engineer

- `docs/development/maintenance-execution-handover-v102.md`
- `docs/development/engineer-reference-v102.md`
- `prisma/schema.prisma` sebagai source of truth ERD/data dictionary
- `DEPLOYMENT.md` dan `docs/deployment/`

## Quick Setup resmi

Dari clone bersih:

```powershell
npm run setup:dev
npm run dev
```

Jika `.env` belum ada, wizard meminta pilihan:

```text
1. Gunakan database QA existing
2. Siapkan database QA disposable baru
3. Mode demo tanpa database
4. Konfigurasi manual
0. Keluar
```

Mode QA existing memvalidasi target loopback `127.0.0.1:55432`, `current_database()`, port server, PostGIS, migration ledger catalog, dan tabel aplikasi. Provider OSM road dan Esri satellite development dikonfigurasi terpisah dari database. Credential wizard masked dan tidak dicetak.

Mode demo tidak memakai database dan memakai JSON fallback. Konfigurasi valid digunakan ulang tanpa meminta credential ulang. Setup tidak menjalankan reset, seed, migration, atau `db push` otomatis terhadap QA existing.

`npm run restart` menjalankan `npm run dev`, sehingga `dev-runtime.ts` dan guard database tetap dipakai.

## Bukti lokal

```powershell
node qa\maintenance-execution.mjs
npm run typecheck
npm run build
npx tsx --test tests/setup-dev-integration.test.ts
```

Execution lokal tidak sama dengan Git clone aktual dan tidak membuktikan office infrastructure. Jangan klaim Git clone, Task Scheduler, Windows Service, Caddy, TLS, atau production restore tervalidasi sebelum diuji pada lingkungan yang disetujui.
