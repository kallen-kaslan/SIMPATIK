import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { parseEnv } from "node:util";
import { amankanEnv } from "./lib/amankan-env";
import { profileFromEnv, validateEnvironmentProfile } from "./lib/environment-profiles";
import { buatRencanaSetup, validateQaTarget, type SetupMode } from "./setup-plan";
import { buatDatabaseUrl } from "./lib/deployment-config";

const root = resolve(process.cwd());
const envPath = resolve(root, ".env");
const road = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const satellite = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

function ask(prompt: string) {
  const rl = createInterface({ input: stdin, output: stdout });
  return rl.question(prompt).finally(() => rl.close());
}
async function masked(prompt: string) {
  if (!stdin.isTTY || !stdout.isTTY) throw new Error("Setup credential membutuhkan terminal interaktif.");
  const { emitKeypressEvents } = await import("node:readline");
  emitKeypressEvents(stdin);
  stdin.setRawMode?.(true);
  stdin.resume();
  stdout.write(prompt);
  return new Promise<string>((resolvePassword, reject) => {
    let value = "";
    const done = () => { stdin.off("keypress", onKey); stdin.setRawMode?.(false); stdin.pause(); stdout.write("\n"); };
    const onKey = (text: string | undefined, key: { name?: string; ctrl?: boolean }) => {
      if (key.ctrl && key.name === "c") { done(); reject(new Error("Setup dibatalkan.")); return; }
      if (key.name === "return" || key.name === "enter") { done(); resolvePassword(value); return; }
      if (key.name === "backspace") { value = value.slice(0, -1); return; }
      if (text && !key.ctrl && !/[\x00-\x1f\x7f]/.test(text)) value += text;
    };
    stdin.on("keypress", onKey);
  });
}
function template(databaseUrl = "") {
  return [
    "NODE_ENV=development",
    "PORT=3000",
    "NEXT_TELEMETRY_DISABLED=1",
    databaseUrl ? "QA_SANDBOX=1" : "",
    databaseUrl ? "QA_RUN_ID=simpatik-local" : "",
    databaseUrl ? "QA_DATABASE_NAME=simpatik_qa" : "",
    databaseUrl ? "QA_DATABASE_PORT=55432" : "",
    databaseUrl ? `DATABASE_URL=${JSON.stringify(databaseUrl)}` : "",
    `NEXT_PUBLIC_MAP_TILE_URL=${JSON.stringify(road)}`,
    `NEXT_PUBLIC_MAP_TILE_ATTRIBUTION=${JSON.stringify("OpenStreetMap contributors")}`,
    `NEXT_PUBLIC_MAP_SATELLITE_TILE_URL=${JSON.stringify(satellite)}`,
    `NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION=${JSON.stringify("Powered by Esri")}`,
  ].filter(Boolean).join("\n") + "\n";
}
function printPlan(mode: SetupMode, databaseUrl?: string) {
  const plan = buatRencanaSetup({ mode, databaseUrl, qaApproved: mode !== "manual", migrateApproved: false, fixturesApproved: false });
  console.log(`SETUP_PLAN: ${plan.mode}; database mutation: ${plan.mutatesDatabase ? "yes" : "no"}.`);
  return plan;
}
async function configureQa() {
  const user = (await ask("User database QA [qa_app]: ")).trim() || "qa_app";
  const password = await masked("Sandi database QA (tersembunyi): ");
  const database = (await ask("Nama database QA [simpatik_qa]: ")).trim() || "simpatik_qa";
  const databaseUrl = buatDatabaseUrl({ user, password, host: "127.0.0.1", port: 55432, database });
  validateQaTarget(databaseUrl);
  validateEnvironmentProfile("development", { DATABASE_URL: databaseUrl });
  const email = (await ask("Email administrator lokal: ")).trim().toLowerCase();
  const adminPassword = await masked("Sandi administrator lokal (tersembunyi): ");
  const again = await masked("Ulangi sandi administrator: ");
  if (!email || adminPassword !== again) throw new Error("Email admin kosong atau kedua sandi tidak sama.");
  const secured = await amankanEnv(template(databaseUrl), { email, sandi: adminPassword });
  writeFileSync(envPath, secured.teks, { encoding: "utf8", mode: 0o600, flag: "wx" });
  printPlan("reuse-qa", databaseUrl);
  console.log("ENV_READY: konfigurasi QA tersimpan tanpa mencetak credential.");
  return "reuse-qa" as const;
}
async function chooseMode(): Promise<SetupMode | "exit"> {
  console.log("\nQuick Setup SIMPATIK\n  1. Gunakan database QA existing\n  2. Siapkan database QA disposable baru\n  3. Mode demo tanpa database\n  4. Konfigurasi manual\n  0. Keluar");
  const choice = (await ask("Pilih [0-4]: ")).trim();
  return ({ "1": "reuse-qa", "2": "new-qa", "3": "demo", "4": "manual", "0": "exit" } as const)[choice] ?? "exit";
}
export async function ensureEnvironment() {
  if (existsSync(envPath)) {
    const values = parseEnv(readFileSync(envPath, "utf8"));
    const profile = profileFromEnv(values);
    validateEnvironmentProfile(profile, values);
    if (values.DATABASE_URL) {
      validateQaTarget(values.DATABASE_URL);
      printPlan("reuse-qa", values.DATABASE_URL);
      console.log("ENV_REUSED: konfigurasi QA existing dipertahankan.");
      return "reuse-qa" as const;
    }
    printPlan("demo");
    console.log("ENV_REUSED: mode demo dipertahankan.");
    return "demo" as const;
  }
  const mode = await chooseMode();
  if (mode === "exit") return "exit" as const;
  if (mode === "reuse-qa") return configureQa();
  if (mode === "demo") {
    const secured = await amankanEnv(template());
    writeFileSync(envPath, secured.teks, { encoding: "utf8", mode: 0o600, flag: "wx" });
    printPlan("demo");
    console.log("ENV_READY: mode demo dan basemap development dikonfigurasi.");
    return "demo" as const;
  }
  if (mode === "new-qa") {
    printPlan("new-qa", "postgresql://qa:placeholder@127.0.0.1:55432/simpatik_qa");
    console.log("SETUP_PENDING_APPROVAL: provisioning QA baru tidak dijalankan otomatis.");
    return "pending" as const;
  }
  printPlan("manual");
  console.log("SETUP_MANUAL: salin .env.example ke .env lalu jalankan ulang npm run setup:dev.");
  return "manual" as const;
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/setup-wizard.ts")) {
  ensureEnvironment().then((mode) => { process.exitCode = mode === "reuse-qa" || mode === "demo" ? 0 : 10; }).catch((error) => { console.error(`SETUP_ENV_FAILED: ${(error as Error).message}`); process.exitCode = 20; });
}
