import { URL } from "node:url";
import { redaksiRahasia } from "./deployment-config";

export type EnvironmentProfile = "development" | "test" | "production";
export type EnvironmentValues = Readonly<Record<string, string | undefined>>;

export function profileFromEnv(env: EnvironmentValues = process.env): EnvironmentProfile {
  if (env.NODE_ENV === "production") return "production";
  if (env.NODE_ENV === "test" || env.QA_RUN_ID) return "test";
  return "development";
}

export function validateEnvironmentProfile(profile: EnvironmentProfile, env: EnvironmentValues): void {
  if (profile === "production") {
    if (!env.DATABASE_URL) throw new Error("DATABASE_URL wajib untuk production.");
    if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) throw new Error("SESSION_SECRET wajib minimal 32 karakter.");
  }
  if (env.DATABASE_URL) {
    let url: URL;
    try { url = new URL(env.DATABASE_URL); } catch { throw new Error("DATABASE_URL tidak valid."); }
    if (url.port === "5432") throw new Error("PostgreSQL port 5432 ditolak oleh environment guard.");
  }
}

export function projectChildEnvironment(values: EnvironmentValues, inherited: EnvironmentValues = process.env): NodeJS.ProcessEnv {
  const safe: NodeJS.ProcessEnv = Object.create(null) as NodeJS.ProcessEnv;
  for (const key of ["PATH", "SystemRoot", "WINDIR", "COMSPEC", "TEMP", "TMP", "PATHEXT", "USERPROFILE", "LOCALAPPDATA", "APPDATA"]) if (inherited[key]) safe[key] = inherited[key]!;
  for (const [key, value] of Object.entries(values)) if (value !== undefined && !key.startsWith("PG") && key !== "PRISMA_DATABASE_URL") safe[key] = value;
  return safe;
}

export function diagnosticEnvironment(env: EnvironmentValues): string {
  return redaksiRahasia(Object.entries(env).map(([key, value]) => `${key}=${value ?? ""}`).join("\n"));
}
