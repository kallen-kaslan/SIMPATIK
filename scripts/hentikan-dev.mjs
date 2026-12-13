import { execSync } from "node:child_process";
const requested = process.argv.slice(2)[0] ?? process.env.PORT ?? "3000";
if (!/^(3101|3102|3000)$/.test(requested)) {
  console.error("Port harus 3101 atau 3102 (3000 untuk kompatibilitas lama).");
  process.exit(20);
}
const port = requested;
let keluaran = "";
try {
  keluaran = execSync("netstat -ano -p tcp", { encoding: "utf8" });
} catch (e) {
  console.error("Gagal membaca daftar port:", e.message);
  process.exit(1);
}
const pid = [...new Set(keluaran.split("\n").map((l) => l.trim().split(/\s+/)).filter((c) => c[3] === "LISTENING" && c[1]?.endsWith(`:${port}`)).map((c) => c[4]).filter(Boolean))];
if (!pid.length) {
  console.log(`Tidak ada server yang mendengarkan port ${port}.`);
  process.exit(0);
}
for (const p of pid) {
  try {
    execSync(`taskkill /PID ${p} /T /F`, { stdio: "pipe" });
    console.log(`Dihentikan: PID ${p} (port ${port}) beserta anak prosesnya.`);
  } catch {
    console.log(`PID ${p} sudah tidak berjalan.`);
  }
}
