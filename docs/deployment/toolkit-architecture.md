# Deployment Toolkit Architecture

Status: design only. Phase 2A tidak membuat atau menjalankan script deployment.

## Recommendation

Gunakan kombinasi **PowerShell modular scripts + thin coordinator** untuk native Windows setelah assessment dan policy server disetujui.

- Windows PowerShell 5.1 menjadi compatibility floor untuk preflight dasar karena tersedia luas pada Windows.
- PowerShell 7 menjadi optional runtime jika server memilikinya dan test matrix menyatakan kompatibel.
- Script harus menghindari syntax/cmdlet PowerShell 7-only pada jalur 5.1.
- Modular scripts mudah di-review, diuji, dan dijalankan ulang.
- Coordinator memberi urutan dan checkpoint untuk operator pemula.
- Satu CLI penuh terlalu sulit dipulihkan saat RDP terputus dan berisiko menyembunyikan side effect.
- Script langsung tanpa coordinator mudah menghasilkan urutan deployment yang salah.

Modul yang melakukan perubahan harus mendukung `-DryRun` dan berhenti sebelum eksekusi sampai mendapat persetujuan. Preflight selalu read-only; tidak menyediakan mode mutasi. Pemeriksaan konektivitas opsional memerlukan izin terpisah.

## Phase 3A module candidates

```text
deployment/
  README.md
  requirements.json
  periksa-server.ps1       # read-only, dapat ditransfer sebelum clone
  pasang-prasyarat.ps1     # dry-run default, approval required
  siapkan-database.ps1     # topology-aware, backup gate
  siapkan-aplikasi.ps1     # release/commit, env path, frozen install/build
  pasang-service.ps1       # OS-specific, no service replacement silently
  periksa-status.ps1       # service/readiness/version/log summary
  update-aplikasi.ps1      # staged version, checkpoint, no blind git pull
  backup-database.ps1      # approved destination, sanitized output
  rollback-aplikasi.ps1    # app rollback, migration compatibility gate
```

Baseline Windows memungkinkan ekstensi `.ps1`. Nama, service wrapper, reverse proxy, dan lokasi instalasi tetap kandidat, bukan keputusan sebelum assessment.

## A. Server preflight

Preflight harus dapat dipindahkan dan dijalankan sebelum Git, Node.js, atau SIMPATIK tersedia.

Read-only checks:

- Windows edition/build, architecture, CPU, RAM, storage, and PowerShell 5.1/7 availability.
- Administrator capability and effective service-account constraints.
- PATH visibility versus installed software discovery.
- Node/npm/Git/OpenSSH/PostgreSQL/CLI/IIS/other proxy/Windows Service candidates versions.
- PostgreSQL Windows service candidates and local/remote topology evidence.
- Microsoft Visual C++ Runtime and Prisma native engine compatibility evidence.
- Configurable port conflicts and relevant Windows Firewall rules, tanpa network scanning.
- Existing Windows Services, IIS sites/app pools, application names, and likely collision points.
- NTFS roots/ACL suitability for application, config, data, logs, and backups.
- External connectivity only with explicit flag and approved destination.

Output:

- `READY`
- `READY WITH REQUIREMENTS`
- `NOT READY`
- `UNVERIFIED`

Output tidak boleh memuat credential, full connection string, environment values, atau secret.

## B. Prerequisite installer

Flow:

1. Detect installed/version/source.
2. Compare against approved compatibility matrix.
3. Print dry-run actions and source/checksum/signature.
4. Stop for administrator approval.
5. Install only missing/incompatible component.
6. Verify version and service state.
7. Record result and rollback guidance.

Tidak boleh mengganti PostgreSQL existing, meng-upgrade OS secara paksa, mengubah global PATH, mengubah firewall, atau membuat service tanpa approval. Sediakan manual/offline path.

## C. Database setup

Mendukung database lokal atau host internal terpisah.

Gates:

- topology and owner confirmed;
- runtime account and migration account separated where feasible;
- backup exists before existing database change;
- PostGIS availability confirmed;
- database/schema identity verified without printing credentials;
- migration command explicitly approved;
- admin bootstrap performed through protected input, not seed operational data;
- readiness check passes after migration.

## D. Application deployment

1. Choose approved commit or release bundle.
2. Validate checksum/version.
3. Prepare separate version directory.
4. Place private environment outside source tree.
5. Frozen install from approved source/cache.
6. Generate Prisma Client/build.
7. Run database preflight and approved migration separately.
8. Start candidate service.
9. Check liveness/readiness and smoke flow.
10. Switch ingress only after checks pass.

No `npm run dev` in production. No automatic migration on every service startup.

## E. Background service

Windows-first candidates, selected after assessment:

1. Existing approved Windows Service mechanism.
2. WinSW or another approved wrapper that can run the Node process under Windows Service Control Manager. Registering `node.exe` alone does not make it a Windows Service.
3. Existing enterprise service platform.

Linux `systemd`, WSL, Docker, and process managers are not baseline choices for this Windows target.

Requirements:

- survives RDP disconnect/logout/reboot;
- uses minimum service account rights;
- has bounded crash restart policy;
- stores sanitized logs separately;
- does not install dependencies or migrate automatically at restart;
- exposes status and version for operator verification.

## F. Reverse proxy and HTTPS

Check existing IIS first. Reuse it if approved and compatible; otherwise evaluate another approved Windows reverse proxy. Do not install or replace a proxy automatically.

Requirements:

- internal DNS and trusted certificate;
- configurable ingress port;
- backend loopback binding when proxy is local;
- sanitized trusted proxy policy for forwarded headers;
- Secure cookie works over HTTPS;
- database port not exposed unnecessarily;
- firewall changes reviewed separately.

## G. Maintenance, backup, rollback

Every mutating module records:

- current version;
- target version;
- timestamp;
- operator/checkpoint ID without secrets;
- result and recovery instruction.

Update uses side-by-side application directories and explicit switch. Application rollback must not delete operational data. Database rollback is a separate DBA procedure: prefer forward fix; restore only with approved backup, compatibility review, downtime, and RPO/RTO decision.

## RDP interruption model

- Each module is idempotent or detects an incomplete prior checkpoint.
- No command assumes terminal continuity or an active RDP window.
- Windows Service owns application lifetime; closing PowerShell must not stop production.
- State is written to protected deployment metadata, not to Git.
- Resume first runs read-only status, then presents continue/recover choices.
- If status is ambiguous, stop and escalate; never repeat destructive setup automatically.

## Phase 3A toolkit checks

- Preflight before Git and Node.js are installed; distinguish missing software from software absent from PATH.
- Run the same read-only checks in Windows PowerShell 5.1 and, where supported, PowerShell 7.
- Use synthetic shared-server fixtures with an occupied port, an existing Windows Service, and an IIS binding. Confirm dry-run leaves them intact.
- Confirm an interrupted step can resume without repeating a completed mutation; inspect sanitized output for secrets.

## Phase 3B clean Windows simulation

Before office deployment, rehearse on a clean Windows VM representative of the target edition/build and CPU architecture, with a synthetic database and synthetic data. Start without optional tooling to verify preflight and prerequisite detection. Validate the selected online/offline path, Prisma native engine and VC++ runtime compatibility, quoted Windows paths, and NTFS ACLs under the actual service identity.

Confirm the service survives RDP disconnect, logout, and shutdown of the development PC; auto-starts on reboot; and can restart with bounded crash recovery. Confirm database unavailability blocks readiness without running migrations. Exercise an update with files held open and verify rollback retains config, data, logs, and backups. Unverified or failing checks block office deployment.
