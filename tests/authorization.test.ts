import assert from "node:assert/strict";
import test from "node:test";
import {
  type IdentitasPengguna,
  bolehKelolaAkun,
  bolehKelolaMaster,
  bolehAksesSesi,
  bolehUbahAdmin,
  bootstrapAdminEmail,
} from "../src/lib/otorisasi";

test("bootstrap admin memakai email konfigurasi eksplisit, bukan akun pertama", () => {
  assert.equal(bootstrapAdminEmail({ ADMIN_EMAIL: " Admin@Example.Test " }), "admin@example.test");
  assert.equal(bootstrapAdminEmail({}), null);
});

test("USER dapat membaca workspace miliknya tetapi tidak workspace tanpa owner atau milik user lain", () => {
  const user: IdentitasPengguna = { id: "user-a", email: "a@example.test", role: "USER", aktif: true };
  assert.equal(bolehAksesSesi(user, "user-a"), true);
  assert.equal(bolehAksesSesi(user, "user-c"), false);
  assert.equal(bolehAksesSesi(user, null), false);
});

test("ADMIN tidak otomatis dapat membaca workspace pegawai lain", () => {
  const admin: IdentitasPengguna = { id: "admin", email: "admin@example.test", role: "ADMIN", aktif: true };
  assert.equal(bolehAksesSesi(admin, "user-a"), false);
  assert.equal(bolehAksesSesi(admin, "admin"), true);
});

test("last active ADMIN cannot be deactivated or demoted", () => {
  const admin: IdentitasPengguna = { id: "a", email: "a", role: "ADMIN", aktif: true };
  assert.equal(bolehUbahAdmin(admin, { role: "ADMIN", aktif: true }, 2), true);
  assert.equal(bolehUbahAdmin(admin, { role: "USER", aktif: true }, 1), false);
  assert.equal(bolehUbahAdmin(admin, { role: "ADMIN", aktif: false }, 1), false);
});

test("hanya ADMIN aktif dapat mengelola akun dan Master Data", () => {
  assert.equal(bolehKelolaAkun({ id: "a", email: "a", role: "ADMIN", aktif: true }), true);
  assert.equal(bolehKelolaMaster({ id: "a", email: "a", role: "ADMIN", aktif: true }), true);
  assert.equal(bolehKelolaAkun({ id: "u", email: "u", role: "USER", aktif: true }), false);
  assert.equal(bolehKelolaMaster({ id: "u", email: "u", role: "USER", aktif: true }), false);
  assert.equal(bolehKelolaMaster({ id: "a", email: "a", role: "ADMIN", aktif: false }), false);
});
