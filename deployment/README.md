# SIMPATIK Deployment Toolkit

Toolkit Windows-first untuk Maintenance Center, preflight lokal, diagnostic tersanitasi, dan isolated QA execution. Default semua module read-only atau dry-run.

Entry point operator:

```cmd
mulai-deploy.cmd
```

Launcher meneruskan menu ke `deployment\maintenance-center.ps1`. Action yang benar-benar operasional hanya berlaku pada QA/local process yang dimulai toolkit; update production, service kantor, Task Scheduler, Caddy, TLS, dan firewall tetap guarded/pending actual-server validation.

## Mulai

```cmd
mulai-deploy.cmd
```

PowerShell langsung:

```powershell
powershell.exe -NoProfile -File deployment\menu-deployment.ps1
powershell.exe -NoProfile -File deployment\periksa-server.ps1
powershell.exe -NoProfile -File qa\deployment-simulation.ps1
```

## Approval

Mutasi, bila kelak diaktifkan setelah review, wajib memakai `-Apply -ConfirmApproval`. Current local modules tetap berhenti setelah menampilkan rencana. Tidak ada automatic migration, service registration, database rollback, firewall/IIS change, atau install software.

## Maintenance Center integration

Maintenance Center target `E:\\website\\SIMPATIK` is not accessed by this toolkit. It can invoke these dry-run-safe modes after a separately approved integration:

```powershell
.\deployment\diagnose.ps1 -QaOnly
.\deployment\repair-config.ps1 -ConfigPath <external-config>
.\deployment\update-aplikasi.ps1 -Version v1.0.2
.\deployment\rollback-aplikasi.ps1 -Version <versi-sebelumnya>
```

Fresh install uses configuration wizard; existing update reuses validated external configuration. All mutating modes require `-Apply -ConfirmApproval`. Database rollback is always refused by the application toolkit.

## Exit codes

`0` sukses; `10` warning/ready with requirements; `20` konfigurasi; `30` belum siap; `40` ditolak; `50` gagal.

## Environment

`deployment\atur-environment.ps1` meminta password dengan masked input. Secret dikirim melalui stdin ke helper Node, tidak melalui argv dan tidak dicetak. File output tidak ditimpa tanpa approval. Simulasi memakai credential sintetis saja.

## Database safety

Diagnostic database tidak punya default connection. Target QA yang diizinkan hanya `127.0.0.1:55432/simpatik_qa`. Port `5432` tetap diblokir oleh toolkit tanpa approval eksplisit. Tidak ada akses office server atau data operasional.

## Batas status

Windows 10, server kantor, service wrapper, IIS, firewall, TLS, ACL, dan topology produksi masih `UNVERIFIED`. Toolkit ini bukan approval deployment atau Phase 2B.
