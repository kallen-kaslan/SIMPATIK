import { spawn } from "node:child_process";
import { cpSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const runtime = resolve(root, "qa-artifacts/2026-12-07-gate-1a/runtime-app");
for (const name of ["src", "public"]) cpSync(resolve(root, name), resolve(runtime, name), { recursive: true });
for (const name of ["package.json", "next.config.ts", "postcss.config.mjs", "tsconfig.json"]) cpSync(resolve(root, name), resolve(runtime, name));
const env = {
  QA_SANDBOX: "1",
  NODE_ENV: "development",
  PORT: "3100",
  DATABASE_URL: "",
  ADMIN_EMAIL: "",
  ADMIN_PASSWORD_HASH: "",
  E2E_ADMIN_EMAIL: "",
  E2E_ADMIN_PASSWORD: "",
  E2E_ADMIN_PASSWORD_HASH: "",
  SESSION_SECRET: "qa-only-session-secret-32-characters",
  NEXT_PUBLIC_MAP_TILE_URL: process.env.NEXT_PUBLIC_MAP_TILE_URL || "",
  NEXT_PUBLIC_MAP_TILE_ATTRIBUTION: process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION || "",
  NEXT_PUBLIC_MAP_SATELLITE_TILE_URL: process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL || "",
  NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION: process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION || "",
  NEXT_TELEMETRY_DISABLED: "1",
  PATH: process.env.PATH,
};

execFileSync(process.execPath, [resolve(root, "qa/assert-qa-env.mjs")], { cwd: root, env, stdio: "inherit" });

const child = spawn(process.execPath, [resolve(root, "node_modules/next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", "3100"], {
  cwd: runtime,
  env,
  stdio: "inherit",
  windowsHide: true,
});

const stop = (signal) => child.kill(signal);
process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
