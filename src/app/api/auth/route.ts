import { z } from "zod";
import { cookies } from "next/headers";
import { endpoint, json, body, ApiError } from "@/lib/api";
import { tokenBaru, demoDiizinkan } from "@/lib/auth";
import { cocokSandi } from "@/lib/akun";
import { cocokAdminEnv } from "@/lib/admin-env";
import { db, pakaiPostgis } from "@/lib/db";
import { authRateLimitKey, RateLimiter } from "@/lib/rate-limit";
import { bootstrapAdminEmail } from "@/lib/otorisasi";
import { kunciAdministrasi } from "@/lib/administrasi";
const attempts = new RateLimiter();
const accountAttempts = new RateLimiter();
const trustedProxy = process.env.TRUSTED_PROXY === "1"; // single-instance limiter; use shared infrastructure for multi-instance deployments.
export const POST = endpoint(async (req) => {
  const input = await body(
    req,
    z.object({
      email: z.string().max(254).optional(),
      password: z.string().max(256).optional(),
      demo: z.boolean().optional(),
    }),
  );
  const demo = input.demo && demoDiizinkan();
  const key = authRateLimitKey(req, trustedProxy);
  const accountKey = authRateLimitKey(req, trustedProxy, input.email)!;
  const reserveNetwork = !demo && key ? attempts.reserve(key) : undefined;
  const reserveAccount = !demo ? accountAttempts.reserve(accountKey) : null;
  if (!demo && ((key && !reserveNetwork) || !reserveAccount)) {
    reserveNetwork?.(true);
    reserveAccount?.(true);
    throw new ApiError(
      "Terlalu banyak percobaan. Coba lagi dalam 15 menit.",
      429,
    );
  }
  let userId = "demo";
  if (!demo) {
    const email = (input.email ?? "").trim().toLowerCase();
    const filter = { email: { equals: email, mode: "insensitive" as const } };
    const cocok = pakaiPostgis ? await db().pengguna.findMany({ where: filter, take: 2 }) : [];
    let akun = cocok.length === 1 ? cocok[0] : null;
    // Bootstrap creates only an absent account after proof of configured credentials; never promotes an existing USER.
    if (cocok.length === 0 && pakaiPostgis && email === bootstrapAdminEmail() && await cocokAdminEnv(email, input.password ?? "")) {
      akun = await kunciAdministrasi(async (tx) => {
        const existing = await tx.pengguna.findMany({ where: filter, take: 2 });
        if (existing.length) return existing.length === 1 ? existing[0] : null;
        if (await tx.pengguna.count({ where: { role: "ADMIN", aktif: true } })) return null;
        return tx.pengguna.create({ data: { email, nama: "Administrator", sandi: process.env.ADMIN_PASSWORD_HASH!, role: "ADMIN" } });
      });
    }
    if (!akun?.aktif || !await cocokSandi(input.password ?? "", akun.sandi)) {
      reserveNetwork?.(false);
      reserveAccount?.(false);
      throw new ApiError("Email atau kata sandi tidak sesuai.", 401);
    }
    userId = akun.id;
  }
  (await cookies()).set(
    "simpatik-sesi",
    tokenBaru(userId),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 43200,
    },
  );
  if (!demo) {
    reserveNetwork?.(true);
    reserveAccount?.(true);
  }
  return json({ ok: true });
}, false);
export const DELETE = endpoint(async () => {
  (await cookies()).delete("simpatik-sesi");
  return json({ ok: true });
}, false);
