# Online dan Restricted-Network Deployment Strategy

## Online deployment

### Model

Server mengambil approved commit atau release dari repository GitHub private memakai SSH deploy key read-only atau mekanisme identity terbatas yang disetujui perusahaan.

### Syarat

- outbound access ke GitHub telah disetujui;
- deploy credential tidak punya write/admin scope;
- key disimpan dengan permission minimum dan rotation owner jelas;
- branch/commit ditentukan sebelum deployment;
- npm registry dan SheetJS tarball tersedia atau sudah dimirror;
- checksum/version dicatat;
- tidak memakai password GitHub pribadi di server.

### Risiko

- server belum tentu memiliki internet;
- dependency lifecycle scripts perlu review;
- external map tiles adalah browser dependency terpisah;
- repository private tetap bukan tempat data operational, config, backup, atau credential.

## Restricted/offline deployment

### Model

Development PC atau approved build host membuat release bundle. Bundle dipindahkan melalui jalur perusahaan yang disetujui ke server. Server tidak perlu clone atau mengakses npm saat deployment.

### Bundle minimum — Windows target

- approved application source/release atau Next.js standalone output sesuai hasil validasi;
- `package-lock.json` dan manifest;
- Prisma migration dan tool yang disetujui;
- generated Prisma Client/engine yang cocok dengan Windows/CPU/Node runtime;
- Microsoft Visual C++ Runtime installer hanya jika compatibility check membuktikan dibutuhkan;
- `public/vendor` worker assets dan license files;
- PowerShell 5.1-compatible deployment instructions/toolkit;
- build manifest dan checksum;
- sanitized deployment instructions.

Bundle tidak boleh mengasumsikan drive letter, ACL, Windows Service wrapper, IIS, atau PostgreSQL Windows sudah tersedia.

Tidak termasuk:

- `.env`, password/hash/session secret;
- database dump atau backup operasional kecuali transfer recovery yang disetujui;
- `travo.xlsx`, upload/export, log privat, screenshot internal;
- `node_modules` lintas OS/arsitektur tanpa validasi.

### Dependency options

1. Internal npm/artifact mirror.
2. Approved dependency cache yang dibuat pada Windows build host.
3. Fully bundled release artifact setelah Windows Prisma native engine dan file-lock compatibility diuji.
4. Manual offline installers untuk Windows prerequisites, PostgreSQL/PostGIS native, dan Visual C++ Runtime jika diperlukan.
5. Approved Windows Service wrapper package hanya jika service assessment memilihnya.

Pilihan ditentukan setelah server assessment. Jangan menjalankan kedua mode secara bersamaan tanpa kebutuhan.

## Browser runtime offline limitation

Aplikasi server dapat berjalan offline, tetapi basemap OSM/ESRI atau tile URL configured dapat gagal tanpa akses browser ke host tile. Pilihan:

- approved internal tile host;
- basemap lokal yang lisensi dan operasionalnya disetujui;
- mode tanpa basemap dengan peta data internal;
- external tile access dengan privacy/rate-limit approval.

## Release integrity

Setiap bundle memiliki version, source commit/release ID, file manifest, checksum, build timestamp, dan compatibility note. Checksum divergen berarti stop; jangan deploy.

## Update and rollback

- stage version baru side-by-side;
- backup sebelum migration/update;
- validate build and readiness;
- switch service/ingress setelah smoke test;
- rollback application hanya jika database compatible;
- migration rollback bukan operasi otomatis; gunakan forward fix atau approved restore.
