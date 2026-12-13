-- Persist roles and account activation without assigning existing accounts.
CREATE TYPE "Peran" AS ENUM ('ADMIN', 'USER');

ALTER TABLE "pengguna"
  ADD COLUMN "role" "Peran" NOT NULL DEFAULT 'USER',
  ADD COLUMN "aktif" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "sesi_pencocokan"
  ADD COLUMN "pemilik_id" UUID;

CREATE INDEX "sesi_pencocokan_pemilik_id_dibuat_pada_idx"
  ON "sesi_pencocokan"("pemilik_id", "dibuat_pada");

ALTER TABLE "sesi_pencocokan"
  ADD CONSTRAINT "sesi_pencocokan_pemilik_id_fkey"
  FOREIGN KEY ("pemilik_id") REFERENCES "pengguna"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
