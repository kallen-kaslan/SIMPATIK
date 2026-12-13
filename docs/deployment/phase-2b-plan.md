# Phase 2B Production Hardening Plan

Phase 2B belum dimulai. Dokumen ini hanya urutan kerja dan acceptance gates.

## 1. Production storage fail-closed

- Tambahkan environment validation yang membedakan build, startup, readiness, dan request runtime.
- Production tanpa `DATABASE_URL` harus gagal startup/readiness, bukan memilih JSON fallback.
- Validasi koneksi, PostGIS, migration/schema version, dan `SESSION_SECRET` sebelum traffic.
- Pertahankan JSON fallback hanya untuk development/demo sesuai policy.

## 2. Liveness/readiness

- Liveness tidak menyatakan database siap.
- Readiness memeriksa database/PostGIS/schema dan mengembalikan detail minimal.
- `/api/status` tidak boleh memberi status siap palsu.
- Tambahkan tests untuk DB unavailable, PostGIS missing, migration missing, dan successful readiness.

## 3. HTTP hardening

- Tetapkan security headers pada response: CSP yang compatible dengan asset map/font, HSTS hanya pada HTTPS, frame/content-type/referrer/permissions policy.
- Dokumentasikan trusted proxy dan allowed host/scheme.
- Uji Secure cookie melalui HTTPS dan failure pada HTTP production.
- Review CSRF strategy untuk mutation tanpa Origin dan deployment proxy behavior.

## 4. Authentication/session

- Pertahankan scrypt dan cookie httpOnly/SameSite/Secure.
- Putuskan apakah password change/account delete harus mencabut token aktif.
- Jika diperlukan, tambah server-side session version/revocation dengan migration terpisah.
- Rate limiter harus cocok dengan topology: single process documented atau shared/proxy-backed untuk multi-process.
- Jangan menerima forwarded IP dari client langsung; trusted proxy harus menulis header yang dibersihkan.

## 5. Authorization model decision

Owner harus memilih shared, isolated, atau hybrid sebelum schema change.

- Shared: dokumentasikan akses bersama dan delete/export authority.
- Isolated: owner/tenant FK pada resource, filter setiap query, migration, IDOR tests.
- Hybrid: Master catalog shared; sesi/hasil/export owner-scoped atau team-scoped; admin visibility explicit.

Jangan implementasikan asumsi hybrid otomatis.

## 6. Import and transaction boundaries

- Pertahankan Zod server validation sebagai security boundary.
- Tambahkan file byte/range/time limits client-side tanpa mengandalkan worker sebagai server defense.
- Uji malformed CSV/XLSX, wide sheet, compressed input, duplicate headers, oversized request, and partial import rollback.
- Uji concurrency untuk matching, tolerance update, confirmation, delete, and export.

## 7. Dependency and generated assets

- Jalankan native audit pada lockfile saat release review di fase yang mengizinkan.
- Triage reachable high/critical findings; tidak memakai forced audit fix otomatis.
- Putuskan public/vendor tracked versus reproducible generated source.
- Pin manager/version dan dokumentasikan lifecycle script approval.
- Uji clean install dari approved registry/mirror.

## 8. Basemap privacy

- Putuskan external tile approval dan data egress policy.
- Jika internal-only, sediakan internal tile host atau no-basemap mode.
- Pastikan attribution/license/rate-limit.
- Uji browser tanpa internet.

## 9. Acceptance gate

Phase 2B selesai jika:

- production tidak pernah masuk JSON fallback;
- readiness akurat;
- headers, HTTPS, trusted proxy, cookie, and rate limits pass;
- access model disetujui dan IDOR tests pass;
- malformed/oversized/partial imports safe;
- transaction/concurrency tests pass;
- dependency and vendor asset policy reproducible;
- external basemap policy disetujui;
- no schema/migration deployed without explicit approval and backup.
