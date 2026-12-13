import { URL } from "node:url";

export type DeploymentEnv = Readonly<Record<string, string | undefined>>;

export function buatDatabaseUrl(input: {
  user: string;
  password: string;
  host: string;
  port: number | string;
  database: string;
}): string {
  const user = encodeURIComponent(input.user);
  const password = encodeURIComponent(input.password);
  const host = input.host.includes(":") && !input.host.startsWith("[")
    ? `[${input.host}]`
    : input.host;
  return `postgresql://${user}:${password}@${host}:${input.port}/${encodeURIComponent(input.database)}?schema=public`;
}

export function validasiDeploymentEnv(env: DeploymentEnv): void {
  if (env.NODE_ENV !== "production") return;
  if (!env.DATABASE_URL?.trim()) throw new Error("DATABASE_URL wajib untuk deployment.");
  let url: URL;
  try {
    url = new URL(env.DATABASE_URL);
  } catch {
    throw new Error("DATABASE_URL deployment tidak valid.");
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname.slice(1))
    throw new Error("DATABASE_URL deployment harus PostgreSQL.");
  if (url.port === "5432" && env.DEPLOYMENT_TARGET_APPROVED !== "1")
    throw new Error("Port 5432 tidak diizinkan oleh toolkit deployment tanpa approval eksplisit.");
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32)
    throw new Error("SESSION_SECRET wajib minimal 32 karakter untuk deployment.");
}

export function envUntukChildDeployment(
  values: DeploymentEnv,
  inherited: DeploymentEnv = process.env,
): NodeJS.ProcessEnv {
  const safe: NodeJS.ProcessEnv = Object.create(null) as NodeJS.ProcessEnv;
  for (const key of ["PATH", "SystemRoot", "WINDIR", "TEMP", "TMP", "COMSPEC", "PATHEXT", "USERNAME", "USERPROFILE", "HOME", "LOCALAPPDATA", "APPDATA", "ProgramFiles", "ProgramFiles(x86)"])
    if (inherited[key]) safe[key] = inherited[key];
  for (const [key, value] of Object.entries(values))
    if (value !== undefined && key !== "DATABASE_URL" && !key.startsWith("PG") && !key.startsWith("PRISMA_")) safe[key] = value;
  Object.defineProperty(safe, "NODE_ENV", { value: "production", enumerable: true, writable: true });
  Object.defineProperty(safe, "DATABASE_URL", { value: values.DATABASE_URL, enumerable: true, writable: true });
  return safe;
}

export function redaksiRahasia(text: string): string {
  return text
    .replace(/((?:DATABASE_URL|PGPASSWORD|SESSION_SECRET|ADMIN_PASSWORD_HASH|ADMIN_PASSWORD|PASSWORD|SECRET|TOKEN)\s*[=:]\s*)[^\s,;]+/gi, "$1[REDACTED]")
    .replace(/(postgres(?:ql)?:\/\/)([^\s/@]+)(?::[^\s/@]*)?@/gi, "$1[REDACTED]@");
}

export function klasifikasiDatabaseError(error: unknown): { status: string; detail: string } {
  const value = error as { code?: string; message?: string };
  const labels: Record<string, string> = {
    P1000: "AUTHENTICATION_FAILED",
    P1001: "HOST_UNREACHABLE",
    P1003: "DATABASE_NOT_FOUND",
    P2021: "SCHEMA_INCOMPATIBLE",
  };
  const status = (value.code && labels[value.code]) || "DATABASE_CHECK_FAILED";
  return { status, detail: redaksiRahasia(value.message || "Pemeriksaan database gagal.") };
}

export function gabungEnv(
  awal: string,
  input: Partial<{
    dbHost: string;
    dbPort: string;
    dbName: string;
    dbUser: string;
    dbPassword: string;
    appPort: string;
    basemapUrl: string;
    basemapKedua: string;
  }>,
  options: { bolehTimpa: boolean },
): string {
  const lines = awal.replace(/\r\n/g, "\n").split("\n").filter(Boolean);
  const values = new Map(lines.map((line) => {
    const equals = line.indexOf("=");
    return equals < 0 ? [line, ""] : [line.slice(0, equals).trim(), line.slice(equals + 1)];
  }));
  const changed = new Map<string, string>();
  if (input.dbHost && input.dbPort && input.dbName && input.dbUser !== undefined && input.dbPassword !== undefined) {
    changed.set("DATABASE_URL", JSON.stringify(buatDatabaseUrl({ user: input.dbUser, password: input.dbPassword, host: input.dbHost, port: input.dbPort, database: input.dbName })));
  }
  if (input.appPort) changed.set("PORT", input.appPort);
  if (input.basemapUrl !== undefined) changed.set("NEXT_PUBLIC_MAP_TILE_URL", input.basemapUrl);
  if (input.basemapKedua !== undefined) changed.set("NEXT_PUBLIC_MAP_SATELLITE_TILE_URL", input.basemapKedua);
  if (!options.bolehTimpa && [...changed.keys()].some((key) => values.has(key)))
    throw new Error("Konfigurasi sudah ada; tidak ditimpa tanpa persetujuan.");
  for (const [key, value] of changed) values.set(key, value);
  return [...values.entries()].map(([key, value]) => `${key}=${value}`).join("\n") + "\n";
}

export function akarDeployment(
  releaseRoot: string,
  dataRoot: string,
): {
  releaseRoot: string;
  configRoot: string;
  logRoot: string;
  backupRoot: string;
} {
  const join = (root: string, child: string) => `${root.replace(/[\\/]+$/, "") }\\${child}`;
  return {
    releaseRoot: join(releaseRoot, "releases"),
    configRoot: join(dataRoot, "config"),
    logRoot: join(dataRoot, "logs"),
    backupRoot: join(dataRoot, "backups"),
  };
}
