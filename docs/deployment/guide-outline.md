# Panduan Deployment SIMPATIK — Outline Pemula

Dokumen final dibuat setelah server assessment. Contoh command tidak boleh memuat IP, hostname, credential, atau path perusahaan.

## Aturan operator

- Development PC dipakai untuk menyiapkan release dan membuka RDP.
- Server RDP dipakai untuk preflight, instalasi yang disetujui, service, dan status.
- Komputer pegawai dipakai untuk uji akses LAN.
- Jangan menutup RDP sebagai cara menghentikan aplikasi.
- Berhenti saat output berbeda dari expected output, ada service existing yang terdampak, atau diminta hak administrator di luar rencana.
- Minta bantuan IT untuk firewall, TLS, service, PostgreSQL existing, permission, dan backup.

## Gate sebelum deployment kantor — Simulasi Windows bersih

**Komputer:** development PC atau host pengujian yang disetujui, memakai VM Windows bersih dan data sintetis.

**Tindakan:** uji prosedur dari preflight hingga update/rollback pada versi Windows dan arsitektur yang mewakili hasil assessment. Gunakan VM, bukan server kantor, untuk simulasi crash, database belum siap, file lock, dan konflik service.

**Verifikasi:** service tetap aktif setelah RDP disconnect, logout, dan development PC mati; service otomatis start setelah reboot dan dapat direstart secara terkendali.

**Stop jika:** platform target belum dapat dicocokkan atau ada gate yang gagal. Jangan mulai instalasi kantor.

## Checkpoint 0 — Persiapan development PC

**Komputer:** development PC.

**Tindakan:** pilih commit/release, pastikan perubahan lokal tersimpan, siapkan catatan versi dan checklist. Jangan menyalin `.env`, data operasional, backup, atau credential ke bundle.

**Verifikasi:** release identifier dan checksum tercatat.

**Stop jika:** file bundle berisi environment asli, workbook operasional, atau secret.

## Checkpoint 1 — Masuk server melalui RDP

**Komputer:** development PC → server RDP.

**Tindakan:** gunakan akun resmi; jangan menyimpan password di script. Buka PowerShell/terminal yang disetujui.

**Verifikasi:** server identity dan sesi kerja cocok dengan tiket/izin IT; jangan mengubah konfigurasi.

**Stop jika:** hak akses tidak cukup, server shared memiliki maintenance aktif, atau aplikasi existing tidak terdokumentasi.

## Checkpoint 2 — Server assessment read-only

**Komputer:** server RDP.

**Tindakan:** buka Windows PowerShell 5.1 yang disetujui dan jalankan preflight checker dari media yang disetujui sebelum clone/install. PowerShell 7 dipakai hanya jika toolkit dan server assessment menyatakannya kompatibel.

**Expected:** laporan Windows edition/build, architecture, PowerShell, resource, software, Windows Service/IIS, PostgreSQL, Visual C++ Runtime, Prisma compatibility, NTFS roots/ACL, Windows Firewall relevance, port conflict, dan status `READY`, `READY WITH REQUIREMENTS`, `NOT READY`, atau `UNVERIFIED`.

**Verifikasi:** tidak ada service berhenti, file berubah, firewall berubah, atau network scan.

**Stop jika:** port/dependency/resource conflict, database existing tidak jelas, atau hasil UNVERIFIED pada requirement wajib.

## Checkpoint 3 — Persetujuan prasyarat

**Komputer:** server RDP dengan IT/admin.

**Tindakan:** bandingkan kebutuhan dengan software existing; pilih install manual, approved package source, mirror, atau offline installer.

**Expected:** daftar komponen missing/incompatible dan approval eksplisit.

**Stop jika:** installer ingin mengganti/upgrade service existing tanpa persetujuan.

## Checkpoint 4 — Database

**Komputer:** server RDP atau database admin host.

**Tindakan:** konfirmasi topology, least-privilege accounts, PostGIS, backup sebelum perubahan, lalu migration yang disetujui.

**Expected:** database preflight lulus dan schema version sesuai.

**Verifikasi:** tidak ada credential di output; row/data operational tidak diseed otomatis.

**Stop jika:** target database salah, backup tidak tersedia, atau migration compatibility belum disetujui.

## Checkpoint 5 — Application release

**Komputer:** server RDP.

**Tindakan:** clone private dengan read-only deploy credential atau transfer approved bundle; pisahkan application version, config, data, logs, backup.

**Expected:** frozen install/build/preflight selesai pada version directory baru.

**Verifikasi:** lockfile tidak berubah; `.env` berada di lokasi private; build dan readiness lulus.

**Stop jika:** dependency source tidak tersedia, checksum gagal, atau build menimpa data.

## Checkpoint 6 — Service dan HTTPS

**Komputer:** server RDP dengan IT/admin.

**Tindakan:** gunakan Windows Service mechanism yang disetujui; WinSW hanya dipasang jika assessment memilihnya. Cek IIS existing sebelum memilih reverse proxy lain. Konfigurasi TLS/internal DNS/Windows Firewall sesuai approval.

**Expected:** aplikasi berjalan tanpa terminal atau RDP.

**Verifikasi:** tutup PowerShell, disconnect RDP, logout, dan matikan development PC; lalu cek status dari sesi baru. Uji automatic startup setelah reboot pada maintenance window.

**Stop jika:** cookie Secure tidak bekerja, certificate tidak dipercaya, backend terbuka tanpa kebutuhan, atau service account terlalu tinggi.

## Checkpoint 7 — Smoke test LAN

**Komputer:** workstation pegawai.

**Tindakan:** buka URL internal yang disetujui; uji login, import synthetic, matching, map, confirmation, export, logout.

**Expected:** flow berhasil dan tidak ada console/network error yang tidak disetujui.

**Verifikasi:** direct backend port tidak dipakai jika proxy diwajibkan; tidak ada data perusahaan dikirim ke tile host yang tidak disetujui.

## Checkpoint 8 — Reboot and recovery

**Komputer:** server RDP + workstation.

**Tindakan:** lakukan reboot hanya dalam maintenance window yang disetujui. Simulasikan database-not-ready dan crash sesuai runbook.

**Expected:** service otomatis start, readiness menunggu database, recovery policy bounded, log tersanitasi.

**Stop jika:** service loop restart, data berubah sebagian, atau operator tidak dapat menentukan state.

## Checkpoint 9 — Daily operation

**Komputer:** server RDP hanya untuk status/maintenance.

**Tindakan:** gunakan status checker, log rotation, backup schedule, dan health/readiness. Jangan menjalankan `npm run dev`.

## Checkpoint 10 — Update

**Komputer:** development PC menyiapkan release; server RDP menerapkan.

**Tindakan:** backup, deploy side-by-side, preflight, smoke test, switch. Jangan `git pull` branch development tanpa review.

**Rollback:** kembalikan application version jika database compatible. Untuk migration incompatible, stop dan minta DBA; jangan menghapus data.

## Checkpoint 11 — Backup/restore

**Komputer:** server/backup host sesuai IT policy.

**Tindakan:** backup ke storage terpisah, verifikasi artifact/checksum, uji restore pada target yang disetujui.

**Expected:** row counts, constraints, startup, dan smoke flow lulus; RPO/RTO tercatat.

## Troubleshooting map

| Gejala | Tindakan awal | Stop/escalate |
|---|---|---|
| Port conflict | Catat process/service/IIS binding; jangan hentikan | IT menentukan port/service |
| DB not ready | Cek status/readiness/log sanitized | DBA jika koneksi/schema/PostGIS |
| Build gagal | Simpan output sanitized dan version | Jangan switch ingress |
| RDP terputus | Reconnect, jalankan status/read-only resume | Jangan ulang setup mutasi membabi buta |
| Service mati | Cek status/restart policy | IT jika crash loop |
| TLS/cookie gagal | Cek certificate/proxy/trusted host | IT/network admin |
| Backup gagal | Jangan update/migrate | DBA/backup owner |
| Data tidak sesuai | Stop write/export | Owner data dan DBA |
