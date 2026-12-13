import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { maskPassword, parseMenuChoice, parseRoleChoice, validasiPasswordCli } from "../scripts/akun-cli";

test("menu accepts only tambah or hapus", () => {
  assert.equal(parseMenuChoice("1"), "tambah");
  assert.equal(parseMenuChoice("2"), "hapus");
  assert.throws(() => parseMenuChoice("3"), /Pilih 1 atau 2/);
});

test("role choice defaults to USER and accepts explicit ADMIN", () => {
  assert.equal(parseRoleChoice(""), "USER");
  assert.equal(parseRoleChoice("1"), "USER");
  assert.equal(parseRoleChoice("2"), "ADMIN");
  assert.equal(parseRoleChoice("admin"), "ADMIN");
  assert.throws(() => parseRoleChoice("3"), /Role harus/);
});

test("password display contains stars, never plaintext", () => {
  const masked = maskPassword("Sandi-QA-123");
  assert.equal(masked, "************");
  assert.equal(masked.includes("Sandi"), false);
});

test("five-character password is accepted by CLI policy", () => {
  assert.equal(validasiPasswordCli("abcde"), true);
  assert.equal(validasiPasswordCli("abcd"), false);
});

test("account npm script does not require repository .env", () => {
  const packageJson = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(packageJson.scripts.akun, "node --env-file-if-exists=.env --import tsx scripts/akun-cli.ts");
});

test("account CLI explains missing DATABASE_URL without Prisma stack trace", () => {
  const source = readFileSync("scripts/akun-cli.ts", "utf8");
  assert.match(source, /DATABASE_URL belum diatur/);
  assert.match(source, /QA_DATABASE_PORT/);
  assert.doesNotMatch(source, /console\.error\("Kesalahan:", \(error as Error\)\.message\)/);
});

test("admin123 satisfies five-character local CLI password policy", () => {
  assert.equal(validasiPasswordCli("admin123"), true);
});

test("website account creation sends selected role", () => {
  const source = readFileSync("src/app/(kerja)/akun/page.tsx", "utf8");
  assert.match(source, /Tambah akun[\s\S]*?Role/);
  assert.match(source, /sandi: form\.sandi, role/);
});
