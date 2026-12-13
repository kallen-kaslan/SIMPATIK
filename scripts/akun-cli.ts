import { PrismaClient } from "@prisma/client";
import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";
import { hashSandi, emailValid } from "../src/lib/akun";

export function parseMenuChoice(value: string): "tambah" | "hapus" {
  if (value.trim() === "1") return "tambah";
  if (value.trim() === "2") return "hapus";
  throw new Error("Pilih 1 atau 2.");
}

export function parseRoleChoice(value: string): "ADMIN" | "USER" {
  const choice = value.trim().toLowerCase();
  if (!choice || choice === "1" || choice === "user") return "USER";
  if (choice === "2" || choice === "admin") return "ADMIN";
  throw new Error("Role harus 1/USER atau 2/ADMIN.");
}

export function maskPassword(value: string): string {
  return "*".repeat(value.length);
}

export function validasiPasswordCli(value: string): boolean {
  return value.length >= 5;
}

export function pesanKesalahanAkun(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (/Environment variable not found: DATABASE_URL/i.test(message))
    return "DATABASE_URL belum diatur. Jalankan CLI dari D:\\SIMPATIK-CANONICAL dengan QA_DATABASE_PORT=55432 dan target PostgreSQL QA; jangan gunakan port 5432.";
  if (/P1001|Can't reach database|ECONNREFUSED/i.test(message))
    return "Database QA tidak dapat dihubungi. Pastikan PostgreSQL QA port 55432 aktif.";
  if (/P1000|Authentication failed/i.test(message))
    return "Login database QA gagal. Periksa kredensial environment, lalu coba lagi.";
  return "Operasi akun gagal. Periksa konfigurasi DATABASE_URL dan ulangi.";
}

const db = new PrismaClient();
const ringkas = { id: true, nama: true, email: true, role: true, aktif: true, dibuat: true } as const;
const BANTUAN = `
Kelola akun SIMPATIK dari terminal.

  npm run akun                         menu tambah/hapus
  npm run akun -- daftar               daftar semua akun
  npm run akun -- tambah <email> <sandi> [nama] [role]
  npm run akun -- hapus <email>
`;

function keluar(bantuan: string): never {
  console.log(bantuan.trim());
  process.exit(1);
}

function question(prompt: string): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout });
  return new Promise((resolve) => rl.question(prompt, (answer) => { rl.close(); resolve(answer); }));
}

export async function promptPassword(label = "Kata sandi: "): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY) return question(label);
  return new Promise((resolve) => {
    let value = "";
    stdout.write(label);
    stdin.setRawMode?.(true);
    stdin.resume();
    const onData = (chunk: Buffer) => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\u0003") { stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", onData); stdout.write("\n"); process.exit(130); }
        if (char === "\r" || char === "\n") { stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", onData); stdout.write("\n"); resolve(value); return; }
        if (char === "\u007f") { if (value) { value = value.slice(0, -1); stdout.write("\b \b"); } continue; }
        value += char;
        stdout.write("*");
      }
    };
    stdin.on("data", onData);
  });
}

async function tambah(email: string, sandi: string, nama?: string, role: "ADMIN" | "USER" = "USER") {
  if (!emailValid(email)) keluar("Gagal: Format email tidak valid.");
  if (!validasiPasswordCli(sandi)) keluar("Gagal: Kata sandi minimal 5 karakter.");
  if (nama !== undefined && nama.trim().length < 2) keluar("Gagal: Nama minimal 2 karakter.");
  const namaAkhir = nama?.trim() || email.split("@")[0];
  if (await db.pengguna.findUnique({ where: { email } })) keluar(`Gagal: ${email} sudah terdaftar.`);
  const baru = await db.pengguna.create({ data: { nama: namaAkhir, email, sandi: await hashSandi(sandi), role }, select: ringkas });
  console.log(`Akun dibuat: ${baru.email} (${baru.nama})`);
}

async function hapus(email: string) {
  const akun = await db.pengguna.findUnique({ where: { email } });
  if (!akun) keluar(`Gagal: ${email} tidak ditemukan.`);
  const total = await db.pengguna.count();
  if (total === 1 && !process.env.ADMIN_EMAIL) keluar("Gagal: ini akun terakhir dan ADMIN_EMAIL di .env kosong. Isi ADMIN_EMAIL dulu agar tidak terkunci.");
  await db.pengguna.delete({ where: { email } });
  console.log(`Akun dihapus: ${email}`);
}

async function daftar() {
  const akun = await db.pengguna.findMany({ orderBy: { dibuat: "asc" }, select: ringkas });
  if (!akun.length) console.log("Belum ada akun. Tambah: npm run akun");
  else { console.log(`${akun.length} akun:`); akun.forEach((a) => console.log(`  ${a.email}  |  ${a.nama}  |  dibuat ${a.dibuat.toISOString().slice(0, 10)}  |  ${a.id}`)); }
}

async function menu() {
  console.log("\nMenu akun SIMPATIK\n  1. Tambah akun\n  2. Hapus akun");
  const perintah = parseMenuChoice(await question("Pilih [1/2]: "));
  const email = (await question("Email: ")).trim().toLowerCase();
  if (perintah === "tambah") {
    const nama = (await question("Nama (opsional): ")).trim();
    const role = parseRoleChoice(await question("Role [1=USER/2=ADMIN, default 1]: "));
    const sandi = await promptPassword("Kata sandi: ");
    console.log(`Password: ${maskPassword(sandi)}`);
    await tambah(email, sandi, nama || undefined, role);
  } else await hapus(email);
}

export async function main(args = process.argv.slice(2)) {
  const [perintah, ...sisa] = args;
  if (!perintah) return menu();
  if (perintah === "daftar") return daftar();
  if (perintah === "tambah") { const [email, sandi, nama, roleInput] = sisa; if (!email || !sandi) keluar(BANTUAN); return tambah(email, sandi, nama, roleInput ? parseRoleChoice(roleInput) : "USER"); }
  if (perintah === "hapus") { if (!sisa[0]) keluar(BANTUAN); return hapus(sisa[0]); }
  keluar(BANTUAN);
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/").split("/").at(-1) ?? "")) {
  main().catch((error) => { console.error(`Gagal: ${pesanKesalahanAkun(error)}`); process.exitCode = 1; }).finally(() => db.$disconnect());
}
