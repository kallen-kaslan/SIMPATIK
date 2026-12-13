import { spawnSync } from "node:child_process";
import { existsSync, realpathSync, readFileSync, readdirSync } from "node:fs";
import { isAbsolute, relative, resolve, join } from "node:path";
import { parseEnv } from "node:util";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { validasiKonfigurasiProduksi } from "../src/lib/konfigurasi-runtime";
import { envUntukChildDeployment } from "./lib/deployment-config";

const root = fileURLToPath(new URL("..", import.meta.url));
const [action, config, expected, approval] = process.argv.slice(2);
const inside = (base: string, path: string) => {
  const rel = relative(base, path);
  return !rel || (!isAbsolute(rel) && rel !== ".." && !/^\.\.[\\/]/.test(rel));
};

class Failure extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function main() {
  if (!['check', 'migrate', 'build', 'start'].includes(action) || !config)
    throw new Failure(20, "MODE_OR_CONFIG_MISSING");
  if (['migrate', 'build'].includes(action) && approval !== "--confirm-approval")
    throw new Failure(40, "APPROVAL_REQUIRED");
  let configPath: string;
  try { configPath = realpathSync(config); } catch { throw new Failure(20, "CONFIG_NOT_FOUND"); }
  if (inside(realpathSync(root), configPath)) throw new Failure(20, "CONFIG_MUST_BE_EXTERNAL");
  const values = parseEnv(readFileSync(configPath, "utf8"));
  let url: URL;
  try { url = new URL(values.DATABASE_URL ?? ""); } catch { throw new Failure(20, "TARGET_MISMATCH"); }
  const schema = url.searchParams.get("schema");
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.port || url.port === "5432" ||
      `${url.hostname}:${url.port}${url.pathname}` !== expected || (schema !== null && schema !== "public"))
    throw new Failure(20, "TARGET_MISMATCH");
  // Do not let Prisma URL parameters silently divert the verified target.
  const options = [...url.searchParams.keys()];
  if (new Set(options).size !== options.length || options.some((key) => !["schema", "sslmode", "connection_limit", "connect_timeout"].includes(key)))
    throw new Failure(20, "UNSUPPORTED_DATABASE_URL_OPTIONS");

  const databaseUrl = url.href;
  const env = envUntukChildDeployment({ ...values, DATABASE_URL: databaseUrl }, process.env);
  if (action === "build" || action === "start") {
    // Next loads .env* from project root. Deployment must not use a developer file.
    if ([".env", ".env.local", ".env.production", ".env.production.local"].some((name) => existsSync(join(root, name))))
      throw new Failure(20, "RELEASE_CONTAINS_LOCAL_ENV");
    try { validasiKonfigurasiProduksi({ ...values, NODE_ENV: "production" }); }
    catch { throw new Failure(20, "PRODUCTION_CONFIG_INVALID"); }
  }

  // Prisma resolves nearby .env files; reject a release carrying local config before any DB access.
  if (action === "migrate") {
    const names = readdirSync(root).map((name) => name.toLowerCase());
    const prismaNames = readdirSync(join(root, "prisma")).map((name) => name.toLowerCase());
    if ([...names, ...prismaNames].some((name) => /^\.env(?:\.|$)/.test(name) || /^prisma\.config\./.test(name)) || existsSync(join(root, ".config", "prisma.ts")))
      throw new Failure(20, "RELEASE_CONTAINS_LOCAL_ENV");
  }

  if (action === "check" || action === "migrate") {
    const db = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
    try {
      const [identity] = await db.$queryRaw<{ name: string; port: number; postgis: boolean }[]>`
        SELECT current_database() AS name, inet_server_port() AS port,
        EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis') AS postgis`;
      if (identity?.name !== decodeURIComponent(url.pathname.slice(1)) || identity.port !== Number(url.port))
        throw new Failure(20, "DATABASE_IDENTITY_MISMATCH");
      if (!identity.postgis) throw new Failure(30, "POSTGIS_NOT_INSTALLED");
      if (action === "check") {
        await db.pengguna.count();
        await db.gudangMaster.count();
        await db.titikMaster.count();
        await db.sesiPencocokan.count();
        await db.hasilPencocokan.count();
        await db.batchImpor.count();
        console.log("DATABASE_READY");
        return;
      }
    } finally { await db.$disconnect(); }
  }

  // Prisma also loads .env beside its schema; keep release files free of local config.
  if (action !== "start" && [".env", "prisma/.env"].some((name) => existsSync(join(root, name))))
    throw new Failure(20, "RELEASE_CONTAINS_LOCAL_ENV");
  const run = (entry: string, args: string[], stdio: "ignore" | "inherit" = "ignore") => {
    const result = spawnSync(process.execPath, [resolve(root, entry), ...args], { cwd: root, env, stdio, windowsHide: true });
    if (result.status !== 0) throw new Failure(50, "DEPLOYMENT_COMMAND_FAILED");
  };
  const prisma = "node_modules/prisma/build/index.js";
  const next = "node_modules/next/dist/bin/next";
  if (action === "migrate") run(prisma, ["migrate", "deploy"]);
  if (action === "build") {
    run(prisma, ["generate"]);
    run(next, ["build"]);
  }
  if (action === "start") run(next, ["start", "--hostname", "127.0.0.1"], "inherit");
  console.log(action === "migrate" ? "MIGRATION_COMMAND_COMPLETE" : action === "build" ? "BUILD_COMPLETE" : "APPLICATION_STOPPED");
}

void main().catch((error: unknown) => {
  const prismaCode = (error as { code?: string; errorCode?: string }).code ?? (error as { errorCode?: string }).errorCode;
  const known: Record<string, string> = { P1000: "DATABASE_AUTH_FAILED", P1001: "DATABASE_UNREACHABLE", P1003: "DATABASE_NOT_FOUND", P2021: "DATABASE_SCHEMA_NOT_READY", P1010: "DATABASE_PERMISSION_DENIED" };
  console.error(error instanceof Failure ? error.message : known[prismaCode ?? ""] ?? "DEPLOYMENT_FAILED");
  process.exitCode = error instanceof Failure ? error.status : 30;
});
