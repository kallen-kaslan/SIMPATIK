import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { buatDatabaseUrl } from "./lib/deployment-config";
import { emailValid, hashSandi } from "../src/lib/akun";

export type EnvironmentInput = Partial<{
  dbHost: string;
  dbPort: string;
  dbName: string;
  dbUser: string;
  dbPassword: string;
  appPort: string;
  email: string;
  sandi: string;
  basemapUrl: string;
  basemapKedua: string;
}>;

class GalatWizard extends Error {
  constructor(readonly kode: 20 | 40, pesan: string) {
    super(pesan);
  }
}

function validasiInput(input: EnvironmentInput): void {
  if (input.email !== undefined && !emailValid(input.email))
    throw new GalatWizard(20, "Format email tidak valid.");
  if (input.sandi !== undefined && (input.sandi.length < 8 || input.sandi.length > 256))
    throw new GalatWizard(20, "Kata sandi harus 8–256 karakter.");
  if (input.dbPort === "5432")
    throw new GalatWizard(20, "Port 5432 ditolak tanpa approval eksplisit.");
}

function argumen(nama: string): string | undefined {
  const index = process.argv.indexOf(nama);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function pathEksternal(target: string): string {
  const penuh = resolve(target);
  const relatif = relative(process.cwd(), penuh);
  if (!relatif || (!relatif.startsWith("..") && !isAbsolute(relatif)))
    throw new GalatWizard(20, "OutputPath harus berada di luar repository.");
  return penuh;
}

async function jalankanCli(): Promise<void> {
  if (!process.argv.includes("--stdin")) return;
  const output = argumen("--output");
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));

  let input: EnvironmentInput & { existingText?: string };
  try {
    input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new GalatWizard(20, "Input JSON tidak valid.");
  }
  validasiInput(input);
  if (!process.argv.includes("--apply") || !process.argv.includes("--confirm-approval"))
    throw new GalatWizard(40, "Apply memerlukan --apply dan --confirm-approval.");
  if (!output) throw new GalatWizard(20, "OutputPath wajib saat apply.");
  const target = pathEksternal(output);
  if (existsSync(target) && !process.argv.includes("--force"))
    throw new GalatWizard(40, "Konfigurasi sudah ada; gunakan --force setelah review.");
  const hasil = await susunEnvironment(
    input,
    input.existingText ?? (existsSync(target) ? readFileSync(target, "utf8") : ""),
  );
  writeFileSync(target, hasil, { encoding: "utf8", mode: 0o600 });
  console.log("APPLIED: konfigurasi environment ditulis.");
}

void jalankanCli().catch((error: unknown) => {
  const galat = error instanceof GalatWizard ? error : new GalatWizard(20, "Wizard environment gagal.");
  console.error(galat.message);
  process.exitCode = galat.kode;
});

const KUNCI = new Set([
  "DATABASE_URL",
  "PORT",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD_HASH",
  "SESSION_SECRET",
  "NEXT_PUBLIC_MAP_TILE_URL",
  "NEXT_PUBLIC_MAP_SATELLITE_TILE_URL",
]);

/** Baris komentar dan kunci lain dipertahankan; ADMIN_PASSWORD polos selalu dibuang. */
export async function susunEnvironment(input: EnvironmentInput, awal: string): Promise<string> {
  const perubahan = new Map<string, string>();
  if (input.dbHost && input.dbPort && input.dbName && input.dbUser !== undefined && input.dbPassword !== undefined)
    perubahan.set("DATABASE_URL", JSON.stringify(buatDatabaseUrl({ host: input.dbHost, port: input.dbPort, database: input.dbName, user: input.dbUser, password: input.dbPassword })));
  if (input.appPort) perubahan.set("PORT", input.appPort);
  if (input.email) perubahan.set("ADMIN_EMAIL", input.email);
  if (input.sandi) perubahan.set("ADMIN_PASSWORD_HASH", JSON.stringify(await hashSandi(input.sandi)));
  if (input.basemapUrl !== undefined) perubahan.set("NEXT_PUBLIC_MAP_TILE_URL", input.basemapUrl);
  if (input.basemapKedua !== undefined) perubahan.set("NEXT_PUBLIC_MAP_SATELLITE_TILE_URL", input.basemapKedua);

  const baris: string[] = [];
  const sudahAda = new Set<string>();
  for (const lama of awal.replace(/\r\n/g, "\n").split("\n")) {
    const kunci = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(lama)?.[1];
    if (kunci === "ADMIN_PASSWORD") continue;
    if (kunci && KUNCI.has(kunci)) {
      if (sudahAda.has(kunci)) continue;
      sudahAda.add(kunci);
      baris.push(perubahan.has(kunci) ? `${kunci}=${perubahan.get(kunci)}` : lama);
      continue;
    }
    baris.push(lama);
  }
  for (const [kunci, nilai] of perubahan)
    if (!sudahAda.has(kunci)) baris.push(`${kunci}=${nilai}`);
  if (!sudahAda.has("SESSION_SECRET")) baris.push(`SESSION_SECRET=${JSON.stringify(randomBytes(48).toString("hex"))}`);

  return baris.filter((baris, index, semua) => baris.trim() || index < semua.length - 1).join("\n").replace(/\n*$/, "\n");
}