import assert from "node:assert/strict";
import test from "node:test";
import { modePenyimpanan, validasiKonfigurasiProduksi } from "../src/lib/konfigurasi-runtime";
import { pesanSchemaTidakKompatibel } from "../src/lib/api";

test("schema errors produce a sanitized compatibility message", () => {
  assert.equal(pesanSchemaTidakKompatibel({ code: "P2010", meta: { code: "42703", message: 'column "kandidat_master" does not exist' } }), "Database belum kompatibel dengan release aplikasi. Jalankan pemeriksaan migration.");
  assert.equal(pesanSchemaTidakKompatibel({ code: "P2021" }), null);
});

test("production tanpa DATABASE_URL wajib memakai PostGIS dan tidak boleh fallback JSON", () => {
  const env = { NODE_ENV: "production", DATABASE_URL: "" };
  assert.throws(() => validasiKonfigurasiProduksi(env), /DATABASE_URL wajib/);
  assert.equal(modePenyimpanan(env), "postgis");
});

test("development tanpa DATABASE_URL tetap dapat memakai fallback JSON", () => {
  const env = { NODE_ENV: "development", DATABASE_URL: "" };
  assert.doesNotThrow(() => validasiKonfigurasiProduksi(env));
  assert.equal(modePenyimpanan(env), "json");
});

test("DATABASE_URL memilih PostGIS di luar production", () => {
  assert.equal(modePenyimpanan({ NODE_ENV: "development", DATABASE_URL: "postgresql://qa" }), "postgis");
});

test("production menolak URL non-PostgreSQL dan session secret pendek", () => {
  assert.throws(() => validasiKonfigurasiProduksi({ NODE_ENV: "production", DATABASE_URL: "file:local", SESSION_SECRET: "x".repeat(32) }), /PostgreSQL/);
  assert.throws(() => validasiKonfigurasiProduksi({ NODE_ENV: "production", DATABASE_URL: "postgresql://qa@localhost/qa", SESSION_SECRET: "short" }), /SESSION_SECRET/);
  assert.doesNotThrow(() => validasiKonfigurasiProduksi({ NODE_ENV: "production", DATABASE_URL: "postgresql://qa@localhost/qa", SESSION_SECRET: "x".repeat(32), ADMIN_EMAIL: "admin@example.test", ADMIN_PASSWORD_HASH: "scrypt:32768:8:3:" + "a".repeat(32) + ":" + "b".repeat(128) }));
});

test("production menolak admin configuration yang tidak lengkap", () => {
  const base = { NODE_ENV: "production", DATABASE_URL: "postgresql://qa@localhost/qa", SESSION_SECRET: "x".repeat(32) };
  assert.throws(() => validasiKonfigurasiProduksi(base), /ADMIN_EMAIL/);
  assert.throws(() => validasiKonfigurasiProduksi({ ...base, ADMIN_EMAIL: "admin@example.test" }), /ADMIN_PASSWORD_HASH/);
  assert.throws(() => validasiKonfigurasiProduksi({ ...base, ADMIN_EMAIL: "admin@example.test", ADMIN_PASSWORD_HASH: "scrypt:rusak" }), /ADMIN_PASSWORD_HASH/);
  assert.throws(() => validasiKonfigurasiProduksi({ ...base, ADMIN_EMAIL: "bukan-email" }), /ADMIN_EMAIL/);
  assert.doesNotThrow(() => validasiKonfigurasiProduksi({ ...base, ADMIN_EMAIL: "admin@example.test", ADMIN_PASSWORD_HASH: "scrypt:32768:8:3:" + "a".repeat(32) + ":" + "b".repeat(128) }));
});
