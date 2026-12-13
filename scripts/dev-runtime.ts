import path from "node:path";
import { validasiDevDatabase } from "./lib/konfigurasi-dev";

validasiDevDatabase();
const { spawn } = await import("node:child_process");
const nextBin = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, "dev", ...process.argv.slice(2)], { stdio: "inherit", shell: false });
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
