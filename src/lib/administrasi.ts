import { Prisma } from "@prisma/client";
import { db } from "./db";
import { ApiError } from "./api";
import { bolehUbahAdmin, type Peran } from "./otorisasi";

export async function kunciAdministrasi<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
  return db().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(884201612)::text`;
    return fn(tx);
  });
}

export async function pastikanAdminAktifTersisa(
  tx: Prisma.TransactionClient,
  current: { role: Peran; aktif: boolean },
  next: { role: Peran; aktif: boolean },
) {
  if (bolehUbahAdmin(current, next, 1)) return;
  const count = await tx.pengguna.count({ where: { role: "ADMIN", aktif: true } });
  if (!bolehUbahAdmin(current, next, count))
    throw new ApiError("Administrator aktif terakhir tidak dapat dinonaktifkan, diturunkan role-nya, atau dihapus.", 409);
}
