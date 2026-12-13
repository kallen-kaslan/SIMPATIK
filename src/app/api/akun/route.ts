import { z } from "zod";
import { endpoint, json, body, ApiError, uuid } from "@/lib/api";
import { hashSandi, validasiAkun } from "@/lib/akun";
import { db } from "@/lib/db";
import { bolehKelolaAkun, PERAN, type IdentitasPengguna } from "@/lib/otorisasi";
import { kunciAdministrasi, pastikanAdminAktifTersisa } from "@/lib/administrasi";
import type { Prisma } from "@prisma/client";

const bentuk = { nama: z.string().max(80), sandi: z.string().max(200) };
const ringkas = { id: true, nama: true, email: true, role: true, aktif: true, dibuat: true } as const;
function wajibAdmin(me: IdentitasPengguna) {
  if (!bolehKelolaAkun(me)) throw new ApiError("Hanya administrator aktif yang bisa mengelola akun.", 403);
}
async function cekAdmin(tx: Prisma.TransactionClient, id: string) {
  if (!(await tx.pengguna.findUnique({ where: { id, role: "ADMIN", aktif: true }, select: { id: true } })))
    throw new ApiError("Hanya administrator aktif yang bisa mengelola akun.", 403);
}
export const GET = endpoint(async (_req, me) => {
  wajibAdmin(me);
  return json({ akun: await db().pengguna.findMany({ orderBy: { dibuat: "asc" }, select: ringkas }) });
});
export const POST = endpoint(async (req, me) => {
  wajibAdmin(me);
  const i = await body(req, z.object({ ...bentuk, email: z.string().trim().toLowerCase().max(254), role: z.enum(PERAN).default("USER") }));
  const salah = validasiAkun(i.email, i.nama, i.sandi);
  if (salah) throw new ApiError(salah);
  const sandi = await hashSandi(i.sandi);
  return json(await kunciAdministrasi(async (tx) => {
    await cekAdmin(tx, me.id);
    if (await tx.pengguna.findFirst({ where: { email: { equals: i.email, mode: "insensitive" } }, select: { id: true } }))
      throw new ApiError("Email sudah terdaftar.", 409);
    return tx.pengguna.create({ data: { email: i.email, nama: i.nama.trim(), sandi, role: i.role }, select: ringkas });
  }), 201);
});
export const PATCH = endpoint(async (req, me) => {
  wajibAdmin(me);
  const i = await body(req, z.object({ ...bentuk, id: uuid, role: z.enum(PERAN).optional(), aktif: z.boolean().optional() }));
  const sandi = i.sandi ? await hashSandi(i.sandi) : undefined;
  return json(await kunciAdministrasi(async (tx) => {
    await cekAdmin(tx, me.id);
    const akun = await tx.pengguna.findUnique({ where: { id: i.id }, select: { email: true, role: true, aktif: true } });
    if (!akun) throw new ApiError("Akun tidak ditemukan.", 404);
    const salah = i.sandi ? validasiAkun(akun.email, i.nama, i.sandi) : i.nama.trim().length < 2 ? "Nama minimal 2 karakter." : "";
    if (salah) throw new ApiError(salah);
    const next = { role: i.role ?? akun.role, aktif: i.aktif ?? akun.aktif };
    await pastikanAdminAktifTersisa(tx, akun, next);
    return tx.pengguna.update({ where: { id: i.id }, data: { nama: i.nama.trim(), ...next, ...(sandi ? { sandi } : {}) }, select: ringkas });
  }));
});
export const DELETE = endpoint(async (req, me) => {
  wajibAdmin(me);
  const id = uuid.parse(new URL(req.url).searchParams.get("id"));
  if (id === me.id) throw new ApiError("Akun sendiri tidak bisa dihapus.");
  await kunciAdministrasi(async (tx) => {
    await cekAdmin(tx, me.id);
    const akun = await tx.pengguna.findUnique({ where: { id }, select: { role: true, aktif: true } });
    if (!akun) throw new ApiError("Akun tidak ditemukan.", 404);
    await pastikanAdminAktifTersisa(tx, akun, { role: "USER", aktif: false });
    await tx.pengguna.delete({ where: { id } });
  });
  return json({ ok: true });
});
