import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const project = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const runtime = path.join(project, 'qa-artifacts/2026-12-12-local-recovery-freeze/isolated-e2e-runtime');
fs.mkdirSync(runtime, { recursive: true });
for (const name of ['src', 'public']) fs.cpSync(path.join(project, name), path.join(runtime, name), { recursive: true });
for (const name of ['package.json', 'next.config.ts', 'postcss.config.mjs', 'tsconfig.json']) fs.copyFileSync(path.join(project, name), path.join(runtime, name));
if (!fs.existsSync(path.join(runtime, 'node_modules'))) fs.symlinkSync(path.join(project, 'node_modules'), path.join(runtime, 'node_modules'), 'junction');
const qaRoot = 'D:/SIMPATIK-QA/simpatik-qa-01';
const password = fs.readFileSync(path.join(qaRoot, 'secrets/admin.pw'), 'utf8').trim();
const db = 'simpatik_e2e_20261212';
const hash = (await import('node:crypto')).scryptSync('qa-synthetic-password', '0'.repeat(32), 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }).toString('hex');
const env = {};
for (const key of ['SystemRoot', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'PATH', 'PATHEXT', 'LOCALAPPDATA', 'USERPROFILE']) if (process.env[key]) env[key] = process.env[key];
Object.assign(env, {
  QA_SANDBOX: '1', QA_RUN_ID: 'simpatik-e2e-20261212', QA_DATA_DIR: path.join(qaRoot, 'data'),
  QA_DATABASE_NAME: db, QA_DATABASE_PORT: '55432',
  DATABASE_URL: `postgresql://qa_admin:${encodeURIComponent(password)}@127.0.0.1:55432/${db}?schema=public&connection_limit=8`,
  ADMIN_EMAIL: 'qa-admin@simpatik.test', ADMIN_PASSWORD_HASH: `scrypt:32768:8:3:${'0'.repeat(32)}:${hash}`,
  NODE_ENV: 'development', PORT: '3103', SESSION_SECRET: 'qa-e2e-isolated-session-secret-2026',
  NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_MAP_TILE_URL: '', NEXT_PUBLIC_MAP_TILE_ATTRIBUTION: '',
  NEXT_PUBLIC_MAP_SATELLITE_TILE_URL: '', NEXT_PUBLIC_MAP_SATELLITE_TILE_ATTRIBUTION: '',
});
const next = path.join(project, 'node_modules/next/dist/bin/next');
const child = spawn(process.execPath, [next, 'dev', '--hostname', '127.0.0.1', '--port', '3103'], { cwd: runtime, env, stdio: 'inherit', windowsHide: true });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
