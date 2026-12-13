import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseEnv } from "node:util";
import { spawnSync } from "node:child_process";

// Setup wizard is launched through tsx so existing TypeScript helpers stay canonical.

function runEnvironmentWizard(root) {
  const wizard = join(root, "scripts", "setup-wizard.ts");
  const result = spawnSync(process.execPath, ["--import", "tsx", wizard], { cwd: root, stdio: "inherit" });
  return result.status ?? 1;
}

export function setupDev(options = {}) {
  const root = options.root ?? process.cwd();
  const hasDevLock = options.hasDevLock ?? (() => existsSync(`${root}/.next/dev/lock`));
  const run = options.run ?? ((command, args) => {
    if (process.platform === "win32" && command === "npm") {
      const npmCli = process.env.npm_execpath ?? join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
      return spawnSync(process.execPath, [npmCli, ...args], { cwd: root, stdio: "inherit" });
    }
    return spawnSync(command, args, { cwd: root, stdio: "inherit" });
  });
  if (hasDevLock()) {
    console.error("SETUP_BLOCKED_DEV_SERVER: jalankan npm run stop, lalu ulangi npm run setup:dev.");
    return 20;
  }
  const install = run("npm", ["ci", "--include=dev"]);
  if (install.status !== 0) return install.status ?? 1;
  const environmentStatus = options.skipEnvironment || options.run || options.hasEnvironment ? 0 : runEnvironmentWizard(root);
  if (environmentStatus === 10) return 10;
  if (environmentStatus !== 0) return environmentStatus;
  if (!options.run && !options.skipEnvironment && !existsSync(join(root, ".env"))) {
    console.error("SETUP_ENV_NOT_CREATED: wizard tidak membuat .env; setup dihentikan.");
    return 20;
  }
  const localEnvPath = join(root, ".env");
  const localEnv = existsSync(localEnvPath) ? parseEnv(readFileSync(localEnvPath, "utf8")) : process.env;
  const commands = [
    ["npm", ["run", "db:generate"]],
  ];
  if (localEnv.DATABASE_URL) commands.push(["npm", ["run", "db:check"]]);
  commands.push(["npm", ["run", "data:contoh"]]);
  for (const [command, args] of commands) {
    const result = run(command, args);
    if (result.status !== 0) return result.status ?? 1;
  }
  console.log("SETUP_DEV_COMPLETE: dependency, Prisma Client, dan fixture sintetis siap. Migration/seed tidak dijalankan.");
  return 0;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/").split("/").at(-1)))
  process.exitCode = setupDev();
