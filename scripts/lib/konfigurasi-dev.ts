export function validasiDevDatabase(
  env: Readonly<Record<string, string | undefined>> = process.env,
): void {
  const value = env.DATABASE_URL?.trim();
  if (!value) return;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL development tidak valid.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol))
    throw new Error("DATABASE_URL development harus PostgreSQL.");
  if (url.port === "5432")
    throw new Error("PostgreSQL port 5432 tidak diizinkan untuk development.");
}
