import { emailValid, formatHashSandi } from "./akun";

export type ModePenyimpanan = "json" | "postgis";

export function modePenyimpanan(
  env: Readonly<Record<string, string | undefined>> = process.env,
): ModePenyimpanan {
  return env.NODE_ENV === "production" || !!env.DATABASE_URL
    ? "postgis"
    : "json";
}

export function validasiKonfigurasiProduksi(
  env: Readonly<Record<string, string | undefined>> = process.env,
): void {
  if (env.NODE_ENV !== "production") return;
  if (!env.DATABASE_URL?.trim()) throw new Error("DATABASE_URL wajib untuk produksi.");
  let url: URL;
  try {
    url = new URL(env.DATABASE_URL);
  } catch {
    throw new Error("DATABASE_URL tidak valid.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !url.pathname.slice(1))
    throw new Error("DATABASE_URL harus menunjuk database PostgreSQL.");
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32)
    throw new Error("SESSION_SECRET wajib minimal 32 karakter untuk produksi.");
  if (!emailValid(env.ADMIN_EMAIL ?? ""))
    throw new Error("ADMIN_EMAIL wajib valid untuk produksi.");
  if (!formatHashSandi.test(env.ADMIN_PASSWORD_HASH ?? ""))
    throw new Error("ADMIN_PASSWORD_HASH wajib memakai hash scrypt untuk produksi.");
}
