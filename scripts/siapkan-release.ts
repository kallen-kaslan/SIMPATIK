import { createHash } from "node:crypto";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Source bundle only: never traverse unknown roots, runtime data, or developer environments.
const roots = ["src", "prisma", "deployment", "scripts", "public"];
const fixed = [
  "package.json", "package-lock.json", "next.config.ts", "next-env.d.ts",
  "tsconfig.json", "postcss.config.mjs", "mulai-deploy.cmd", "CHANGELOG.md",
  "qa/deployment-simulation.ps1",
  "docs/deployment/release-v1.0.1.md",
  "docs/deployment/security-dependencies-2026-12-10.md",
  "docs/deployment/basemap-policy-v1.0.1.md",
  "docs/deployment/testing-v1.0.1.md",
  "docs/deployment/obsolete-bundles.md",
];
export const RELEASE_EXCLUDES = [
  /(?:^|\/)(?:\.[^/]+|node_modules|data|uploads|exports|backups|qa-artifacts)(?:\/|$)/i,
  /\.(?:env|pem|key|pfx|p12|dump|log|tmp|bak|backup|sqlite3?|db|zip)$/i,
  /(?:credential|secret|private)/i,
];

export function collectReleaseFiles(root: string): string[] {
  const files: string[] = [];
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolute = join(directory, entry.name);
      const path = relative(root, absolute).replaceAll("\\", "/");
      if (RELEASE_EXCLUDES.some((pattern) => pattern.test(path))) continue;
      if (entry.isSymbolicLink()) throw new Error(`Release menolak symlink: ${path}`);
      if (entry.isDirectory()) walk(absolute);
      else if (/^(?:src|scripts)\/.*\.(?:ts|tsx|mjs|js|css)$/.test(path) ||
        /^prisma\/(?:schema\.prisma|migrations\/(?:migration_lock\.toml|[^/]+\/migration\.sql))$/.test(path) ||
        /^deployment\/.*\.(?:ps1|json|md)$/.test(path) ||
        path === "public/pekerja-excel.js" ||
        /^public\/vendor\/(?:papaparse\.min\.js|xlsx\.full\.min\.js|LICENSE-(?:papaparse|sheetjs)\.txt)$/.test(path) ||
        /^public\/contoh\/(?:Data_Tinjauan_Campuran\.csv|Koordinat_Tanpa_Deskripsi\.csv|Master_DIL\.csv|Master_Prabayar\.csv|Master_Trafo_Jabar\.csv|Simulasi_Multi_Sheet\.xlsx)$/.test(path)) files.push(path);
    }
  };
  for (const dir of roots) if (existsSync(join(root, dir))) walk(join(root, dir));
  for (const file of fixed) {
    const source = join(root, file);
    if (!existsSync(source)) continue;
    if (lstatSync(source).isSymbolicLink()) throw new Error(`Release menolak symlink: ${file}`);
    files.push(file);
  }
  return files.sort();
}

export function sha256(file: string) {
  return createHash("sha256").update(readFileSync(file)).digest("hex").toUpperCase();
}

function main() {
  const root = resolve(process.argv[2] ?? process.cwd());
  const output = resolve(process.argv[3] ?? join(root, "..", "SIMPATIK-V1.0.1-release.zip"));
  if (existsSync(output) || existsSync(output + ".sha256")) throw new Error("Output sudah ada; pilih path baru.");
  const stage = mkdtempSync(join(tmpdir(), "simpatik-v1.0.1-"));
  try {
    for (const path of collectReleaseFiles(root)) {
      const target = join(stage, path);
      mkdirSync(dirname(target), { recursive: true });
      cpSync(join(root, path), target);
    }
    const template = join(root, ".env.example");
    if (lstatSync(template).isSymbolicLink()) throw new Error("Release menolak symlink: .env.example");
    mkdirSync(join(stage, "templates"));
    cpSync(template, join(stage, "templates/environment.example"));
    const files = [...collectReleaseFiles(stage), "templates/environment.example"].sort();
    const inventory = files.map((path) => `${sha256(join(stage, path))}  ${path}`).join("\n") + "\n";
    writeFileSync(join(stage, "RELEASE-SHA256.txt"), inventory, "utf8");
    // Pass paths as environment data, not PowerShell source code.
    const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
      "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory($env:RELEASE_STAGE, $env:RELEASE_OUTPUT)"],
    { stdio: "inherit", windowsHide: true, env: { ...process.env, RELEASE_STAGE: stage, RELEASE_OUTPUT: output } });
    if (result.status !== 0) throw new Error("Gagal membuat release zip.");
    writeFileSync(output + ".sha256", `${sha256(output)}  ${output.split(/[\\/]/).at(-1)}\n`, { flag: "wx" });
    console.log(`Release source bundle: ${output}\nFile: ${files.length}\nSHA256: ${sha256(output)}`);
  } finally {
    // Only this invocation's newly allocated staging directory is removed.
    rmSync(stage, { recursive: true, force: true });
  }
}

export function isMainModule(argvPath: string | undefined, moduleUrl: string) {
  return !!argvPath && resolve(argvPath) === resolve(fileURLToPath(moduleUrl));
}
if (isMainModule(process.argv[1], import.meta.url)) main();
