import { cookies } from "next/headers";
import { db, pakaiPostgis } from "./db";
import type { IdentitasPengguna } from "./otorisasi";
import { createHmac, randomBytes, timingSafeEqual, createHash } from "node:crypto";

const state = globalThis as unknown as { sessionKey?: string };
export const emailDemo = "demo@simpatik.local";
function secret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32)
    return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production")
    throw new Error("SESSION_SECRET wajib minimal 32 karakter untuk produksi.");
  return (state.sessionKey ??= randomBytes(32).toString("hex"));
}
export const demoDiizinkan = () =>
  process.env.NODE_ENV !== "production" && !process.env.ADMIN_EMAIL && !process.env.DATABASE_URL;
export function sama(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}
export function tokenBaru(id: string) {
  const payload = Buffer.from(JSON.stringify({ id, exp: Date.now() + 43_200_000 })).toString("base64url");
  return `${payload}.${createHmac("sha256", secret()).update(payload).digest("base64url")}`;
}
export async function pengguna(): Promise<IdentitasPengguna | null> {
  const token = (await cookies()).get("simpatik-sesi")?.value;
  if (!token) return null;
  const [payload, sig, extra] = token.split(".");
  if (!sig || extra !== undefined || !sama(sig, createHmac("sha256", secret()).update(payload).digest("base64url"))) return null;
  let data: { id?: string; exp?: number };
  try { data = JSON.parse(Buffer.from(payload, "base64url").toString()); } catch { return null; }
  if (!data || typeof data.id !== "string" || typeof data.exp !== "number" || data.exp <= Date.now()) return null;
  if (!pakaiPostgis)
    return data.id === "demo" && demoDiizinkan() ? { id: "demo", email: emailDemo, role: "USER", aktif: true } : null;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.id)) return null;
  const akun = await db().pengguna.findUnique({ where: { id: data.id }, select: { id: true, email: true, role: true, aktif: true } });
  return akun?.aktif ? akun : null;
}
