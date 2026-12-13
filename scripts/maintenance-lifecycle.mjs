import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname.replace(/^\/(?:[A-Za-z]:)/, ""));
const port = Number(process.argv[2] ?? "3000");
const action = process.argv[3] ?? "status";
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT_INVALID");
if (!["status", "start", "stop", "restart"].includes(action)) throw new Error("ACTION_INVALID");
const marker = join(process.env.LOCALAPPDATA ?? join(root, ".local"), "SIMPATIK-maintenance-center", `${port}.json`);

function markerValue() {
  if (!existsSync(marker)) return null;
  try { return JSON.parse(readFileSync(marker, "utf8")); } catch { return null; }
}
function commandLine(pid) {
  const output = requireCim(pid);
  return output?.CommandLine ?? "";
}
function requireCim(pid) {
  try {
    const text = execFileSync("wmic", ["process", "where", `ProcessId=${pid}`, "get", "CommandLine", "/value"], { encoding: "utf8", windowsHide: true });
    const match = text.match(/CommandLine=(.*)/s);
    return match ? { CommandLine: match[1].trim() } : null;
  } catch { return null; }
}
function owned(value) {
  if (!value || value.root !== root || value.port !== port) return false;
  const line = commandLine(value.pid);
  return line.includes("maintenance-lifecycle.mjs") || line.includes("dev-runtime") || line.includes("next\\dist\\bin\\next");
}
function stopOwned() {
  const value = markerValue();
  if (!value) return;
  if (!owned(value)) throw new Error("OWNERSHIP_CHECK_FAILED");
  process.kill(value.pid);
  rmSync(marker, { force: true });
  console.log(`STOPPED: PID ${value.pid}, port ${port}`);
}
if (action === "status") {
  const value = markerValue();
  if (!value) { console.log(`STOPPED: no launcher-owned process for port ${port}`); process.exit(0); }
  if (!owned(value)) { console.log("STALE_MARKER: ownership check failed; process not stopped"); process.exit(30); }
  console.log(`RUNNING: PID ${value.pid}, port ${port}`);
  process.exit(0);
}
if (action === "stop" || action === "restart") stopOwned();
if (action === "start" || action === "restart") {
  if (markerValue()) throw new Error("ALREADY_MANAGED");
  const next = join(root, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [next, "dev", "--hostname", "127.0.0.1", "--port", String(port)], { cwd: root, detached: true, stdio: "ignore", windowsHide: true });
  mkdirSync(dirname(marker), { recursive: true });
  writeFileSync(marker, JSON.stringify({ pid: child.pid, port, root, startedAt: new Date().toISOString() }, null, 2), { encoding: "utf8", flag: "wx" });
  child.unref();
  console.log(`STARTED: PID ${child.pid}, port ${port}`);
}
