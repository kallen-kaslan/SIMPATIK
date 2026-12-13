import { URL } from "node:url";

export type SetupMode = "reuse-qa" | "new-qa" | "demo" | "manual";
export type SetupInput = { mode: SetupMode; databaseUrl?: string; qaApproved?: boolean; migrateApproved?: boolean; fixturesApproved?: boolean };
export type SetupPlan = { mode: SetupMode; target?: string; actions: string[]; mutatesDatabase: boolean };

export function validateQaTarget(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  const port = url.port || "5432";
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error("Target harus PostgreSQL.");
  if (!["127.0.0.1", "localhost"].includes(url.hostname) || port !== "55432") throw new Error("Target QA harus loopback port 55432.");
  if (!url.pathname.slice(1)) throw new Error("Nama database QA wajib diisi.");
  return `${url.hostname}:${port}/${url.pathname.slice(1)}`;
}

export function buatRencanaSetup(input: SetupInput): SetupPlan {
  if (input.mode === "reuse-qa") {
    if (!input.databaseUrl || !input.qaApproved) throw new Error("Konfigurasi QA existing belum terverifikasi.");
    return { mode: input.mode, target: validateQaTarget(input.databaseUrl), actions: ["npm ci --include=dev", "npm run db:generate", "schema check"], mutatesDatabase: false };
  }
  if (input.mode === "new-qa") {
    if (!input.qaApproved || !input.databaseUrl) throw new Error("Pembuatan QA membutuhkan target dan approval.");
    const actions = ["npm ci --include=dev", "npm run db:generate", "database identity check"];
    if (input.migrateApproved) actions.push("approved migration");
    if (input.fixturesApproved) actions.push("approved synthetic fixtures");
    return { mode: input.mode, target: validateQaTarget(input.databaseUrl), actions, mutatesDatabase: !!input.migrateApproved || !!input.fixturesApproved };
  }
  if (input.mode === "demo") return { mode: "demo", actions: ["clear database configuration", "npm ci --include=dev", "npm run db:generate", "synthetic JSON fallback"], mutatesDatabase: false };
  return { mode: "manual", actions: ["copy .env.example to .env", "fill approved configuration", "npm ci --include=dev", "npm run db:generate"], mutatesDatabase: false };
}

export function setupActions(plan: SetupPlan): string[] { return [...plan.actions]; }
